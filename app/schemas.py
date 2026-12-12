from pydantic import BaseModel, EmailStr, Field, ConfigDict


class UserCreate(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: EmailStr = Field(max_length=150)
    password: str = Field(min_length=8, max_length=128)


class UserResponse(BaseModel):
    id: int
    name: str
    email: EmailStr
    role: str

    model_config = ConfigDict(from_attributes=True)


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"

from decimal import Decimal
from typing import Optional


class ProductCreate(BaseModel):
    name: str = Field(min_length=2, max_length=150)
    description: Optional[str] = None
    category: str = Field(min_length=1, max_length=100)
    price: Decimal = Field(
        gt=0, max_digits=10, decimal_places=2
    )
    stock: int = Field(ge=0, le=2147483647)
    image_url: Optional[str] = Field(
        default=None, max_length=500
    )


class ProductResponse(ProductCreate):
    id: int

    model_config = ConfigDict(from_attributes=True)   

class CartAdd(BaseModel):
    product_id: int = Field(gt=0)
    quantity: int = Field(default=1, gt=0)


class CartUpdate(BaseModel):
    quantity: int = Field(gt=0)  

from typing import Literal


class OrderCreate(BaseModel):
    shipping_address: str = Field(
        min_length=10,
        max_length=500
    )


class OrderStatusUpdate(BaseModel):
    status: Literal[
        "pending",
        "confirmed",
        "shipped",
        "delivered"
    ]       