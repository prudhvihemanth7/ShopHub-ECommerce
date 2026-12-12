
from decimal import Decimal
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from app.database import get_db
from app.models import CartItem, Product, User
from app.schemas import CartAdd, CartUpdate
from app.auth import get_current_user


router = APIRouter(
    prefix="/cart",
    tags=["Shopping Cart"]
)


# Add product to cart
@router.post("/add", status_code=201)
def add_to_cart(
    data: CartAdd,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):
    product = db.get(Product, data.product_id)

    if not product:
        raise HTTPException(
            status_code=404,
            detail="Product not found"
        )

    item = db.query(CartItem).filter(
        CartItem.user_id == user.id,
        CartItem.product_id == data.product_id
    ).first()

    quantity = data.quantity

    if item:
        quantity += item.quantity

    if quantity > product.stock:
        raise HTTPException(
            status_code=400,
            detail="Insufficient stock"
        )

    if item:
        item.quantity = quantity
    else:
        item = CartItem(
            user_id=user.id,
            product_id=data.product_id,
            quantity=quantity
        )
        db.add(item)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Cart conflict. Please try again"
        )

    db.refresh(item)

    return {
        "message": "Product added to cart",
        "cart_item_id": item.id,
        "quantity": item.quantity
    }


# View shopping cart
@router.get("")
def view_cart(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):
    items = db.query(CartItem).filter(
        CartItem.user_id == user.id
    ).all()

    cart = []
    total = Decimal("0.00")

    for item in items:
        product = item.product
        subtotal = product.price * item.quantity
        total += subtotal

        cart.append({
            "cart_item_id": item.id,
            "product_id": product.id,
            "name": product.name,
            "price": str(product.price),
            "quantity": item.quantity,
            "subtotal": str(subtotal)
        })

    return {
        "items": cart,
        "total_items": sum(
            item.quantity for item in items
        ),
        "total_amount": str(total)
    }


# Update cart quantity
@router.put("/{cart_item_id}")
def update_cart(
    cart_item_id: int,
    data: CartUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):
    item = db.query(CartItem).filter(
        CartItem.id == cart_item_id,
        CartItem.user_id == user.id
    ).first()

    if not item:
        raise HTTPException(
            status_code=404,
            detail="Cart item not found"
        )

    if data.quantity > item.product.stock:
        raise HTTPException(
            status_code=400,
            detail="Insufficient stock"
        )

    item.quantity = data.quantity
    db.commit()

    return {
        "message": "Cart updated successfully",
        "quantity": item.quantity
    }


# Remove product from cart
@router.delete("/{cart_item_id}")
def remove_from_cart(
    cart_item_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):
    item = db.query(CartItem).filter(
        CartItem.id == cart_item_id,
        CartItem.user_id == user.id
    ).first()

    if not item:
        raise HTTPException(
            status_code=404,
            detail="Cart item not found"
        )

    db.delete(item)
    db.commit()

    return {
        "message": "Product removed from cart"
    }


# Clear entire cart
@router.delete("")
def clear_cart(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):
    db.query(CartItem).filter(
        CartItem.user_id == user.id
    ).delete()

    db.commit()

    return {
        "message": "Cart cleared successfully"
    }
