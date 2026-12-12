
from decimal import Decimal
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy.exc import SQLAlchemyError

from app.database import get_db
from app.models import (
    User, Product, CartItem, Order, OrderItem
)
from app.schemas import OrderCreate, OrderStatusUpdate
from app.auth import get_current_user, require_admin


router = APIRouter(
    prefix="/orders",
    tags=["Orders"]
)


# Place Order
@router.post("/checkout", status_code=201)
def checkout(
    data: OrderCreate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):
    try:
        cart_items = db.query(CartItem).filter(
            CartItem.user_id == user.id
        ).order_by(
            CartItem.product_id
        ).with_for_update().all()

        if not cart_items:
            raise HTTPException(
                status_code=400,
                detail="Your cart is empty"
            )

        total = Decimal("0.00")
        products = {}

        # Validate and lock product stock
        for item in cart_items:
            product = db.query(Product).filter(
                Product.id == item.product_id
            ).with_for_update().first()

            if not product:
                raise HTTPException(
                    status_code=404,
                    detail="Product not found"
                )

            if item.quantity > product.stock:
                raise HTTPException(
                    status_code=400,
                    detail=f"Insufficient stock: {product.name}"
                )

            products[product.id] = product
            total += product.price * item.quantity

        # Create order
        order = Order(
            user_id=user.id,
            total_amount=total,
            shipping_address=data.shipping_address,
            status="pending"
        )

        db.add(order)
        db.flush()

        order_id = order.id

        # Create order items and reduce stock
        for item in cart_items:
            product = products[item.product_id]

            order_item = OrderItem(
                order_id=order.id,
                product_id=product.id,
                quantity=item.quantity,
                price=product.price
            )

            db.add(order_item)

            product.stock -= item.quantity

            db.delete(item)

        db.commit()

        return {
            "message": "Order placed successfully",
            "order_id": order_id,
            "total_amount": str(total),
            "status": "pending"
        }

    except HTTPException:
        db.rollback()
        raise

    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Order placement failed"
        )


# Convert order into response
def order_details(order):
    return {
        "order_id": order.id,
        "user_id": order.user_id,
        "total_amount": str(order.total_amount),
        "status": order.status,
        "shipping_address": order.shipping_address,
        "created_at": order.created_at,
        "items": [
            {
                "product_id": item.product_id,
                "name": item.product.name,
                "quantity": item.quantity,
                "price": str(item.price),
                "subtotal": str(
                    item.price * item.quantity
                )
            }
            for item in order.items
        ]
    }


# Customer Order History
@router.get("/my-orders")
def my_orders(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):
    orders = db.query(Order).filter(
        Order.user_id == user.id
    ).order_by(Order.id.desc()).all()

    return [order_details(order) for order in orders]


# Admin - View All Orders
@router.get("/all")
def all_orders(
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin)
):
    orders = db.query(Order).order_by(
        Order.id.desc()
    ).all()

    return [order_details(order) for order in orders]


# View Single Order
@router.get("/{order_id}")
def get_order(
    order_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):
    order = db.get(Order, order_id)

    if not order:
        raise HTTPException(
            status_code=404,
            detail="Order not found"
        )

    if order.user_id != user.id and user.role != "admin":
        raise HTTPException(
            status_code=403,
            detail="Access denied"
        )

    return order_details(order)


# Admin - Update Order Status
@router.put("/{order_id}/status")
def update_order_status(
    order_id: int,
    data: OrderStatusUpdate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin)
):
    order = db.query(Order).filter(
        Order.id == order_id
    ).with_for_update().first()

    if not order:
        raise HTTPException(
            status_code=404,
            detail="Order not found"
        )

    transitions = {
        "pending": "confirmed",
        "confirmed": "shipped",
        "shipped": "delivered"
    }

    if transitions.get(order.status) != data.status:
        raise HTTPException(
            status_code=400,
            detail="Invalid order status transition"
        )

    order.status = data.status
    db.commit()

    return {
        "message": "Order status updated",
        "order_id": order.id,
        "status": order.status
    }
