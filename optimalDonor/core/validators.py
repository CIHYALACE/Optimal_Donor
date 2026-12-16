from django.core.exceptions import ValidationError
from PIL import Image, UnidentifiedImageError

MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024  # 5 MB
ALLOWED_IMAGE_FORMATS = {"JPEG", "PNG", "WEBP", "GIF"}


def validate_uploaded_image(file_obj):
    """Validate uploaded image file size and genuine image format using Pillow."""
    if not file_obj:
        return

    file_size = getattr(file_obj, "size", None)
    if file_size is not None and file_size > MAX_IMAGE_SIZE_BYTES:
        raise ValidationError("Image file size must not exceed 5 MB.")

    try:
        pos = file_obj.tell() if hasattr(file_obj, "tell") else None
        if hasattr(file_obj, "seek"):
            file_obj.seek(0)
        with Image.open(file_obj) as img:
            img_format = (img.format or "").upper()
            img.verify()
        if pos is not None and hasattr(file_obj, "seek"):
            file_obj.seek(pos)
    except (UnidentifiedImageError, OSError, ValueError):
        raise ValidationError("Upload a valid image file (JPEG, PNG, WebP, or GIF).")

    if img_format not in ALLOWED_IMAGE_FORMATS:
        raise ValidationError(
            f"Unsupported image format '{img_format}'. Allowed formats: JPEG, PNG, WebP, GIF."
        )
