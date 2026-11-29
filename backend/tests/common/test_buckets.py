import pytest
from storages.backends.s3 import S3Storage

from common.buckets import bucket_storages
from common.storage import PrivateBucketStorage

CONNECTION = {
    "endpoint": "https://ref.storage.supabase.co/storage/v1/s3",
    "region": "ap-southeast-1",
    "access_key": "key",
    "secret_key": "secret",
}


@pytest.fixture
def configured():
    return bucket_storages(
        public_bucket="public-media",
        private_bucket="private-media",
        public_domain="ref.supabase.co/storage/v1/object/public",
        **CONNECTION,
    )


def test_public_photos_get_a_plain_public_url(configured):
    storage = S3Storage(**configured["default"]["OPTIONS"])

    url = storage.url("workers/photos/rahim.jpg")

    assert url == (
        "https://ref.supabase.co/storage/v1/object/public/public-media/workers/photos/rahim.jpg"
    )


def test_private_documents_never_get_a_url(configured):
    storage = PrivateBucketStorage(**configured["private"]["OPTIONS"])

    assert storage.bucket_name == "private-media"
    with pytest.raises(ValueError):
        storage.url("verification/1/nid.jpg")


def test_uploads_keep_unique_names_and_skip_acls(configured):
    for alias in ("default", "private"):
        options = configured[alias]["OPTIONS"]
        assert options["file_overwrite"] is False
        assert options["default_acl"] is None
        assert options["client_config"].s3 == {"addressing_style": "path"}
