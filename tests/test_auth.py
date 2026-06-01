from auth import _decode_token, create_access_token


def test_create_access_token_decodes_subject():
    token = create_access_token(42)
    payload = _decode_token(token)
    assert payload["sub"] == "42"
    assert isinstance(payload["exp"], int)


def test_decode_rejects_invalid_signature():
    token = create_access_token(1)
    broken = token[:-1] + ("a" if token[-1] != "a" else "b")
    try:
        _decode_token(broken)
    except Exception as exc:  # HTTPException
        assert "Invalid authentication token" in str(exc.detail)
    else:
        raise AssertionError("Expected invalid token to fail")
