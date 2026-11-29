from botocore.config import Config


def bucket_options(*, endpoint, region, access_key, secret_key, bucket):
    return {
        "endpoint_url": endpoint,
        "region_name": region,
        "access_key": access_key,
        "secret_key": secret_key,
        "bucket_name": bucket,
        "default_acl": None,
        "file_overwrite": False,
        "client_config": Config(
            signature_version="s3v4",
            s3={"addressing_style": "path"},
            request_checksum_calculation="when_required",
            response_checksum_validation="when_required",
        ),
    }


def bucket_storages(*, public_bucket, private_bucket, public_domain, **connection):
    return {
        "default": {
            "BACKEND": "storages.backends.s3.S3Storage",
            "OPTIONS": {
                **bucket_options(bucket=public_bucket, **connection),
                "custom_domain": f"{public_domain}/{public_bucket}",
                "querystring_auth": False,
            },
        },
        "private": {
            "BACKEND": "common.storage.PrivateBucketStorage",
            "OPTIONS": bucket_options(bucket=private_bucket, **connection),
        },
    }
