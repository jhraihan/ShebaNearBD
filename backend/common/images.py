from io import BytesIO

from django.core.files.base import ContentFile
from PIL import Image, ImageOps
from rest_framework import serializers


def to_jpeg(upload, *, max_size, field):
    try:
        image = ImageOps.exif_transpose(Image.open(upload))
    except Exception as error:
        raise serializers.ValidationError({field: ["Upload a valid image."]}) from error
    image = image.convert("RGB")
    image.thumbnail((max_size, max_size))
    buffer = BytesIO()
    image.save(buffer, format="JPEG", quality=85, optimize=True)
    return ContentFile(buffer.getvalue())
