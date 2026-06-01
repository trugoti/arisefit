from services import ai_service


def test_ai_cooldown_blocks_immediate_retry():
    ai_service.AI_COOLDOWN_SECONDS = 10
    ai_service.AI_RATE_LIMIT_WINDOW_SECONDS = 60
    ai_service.AI_RATE_LIMIT_MAX_REQUESTS = 5
    ai_service._LAST_REQUEST_AT.clear()
    ai_service._REQUEST_HISTORY.clear()

    assert ai_service.check_ai_rate_limit(10) == 0
    assert ai_service.check_ai_rate_limit(10) > 0


def test_ai_window_rate_limit_blocks_after_max_requests():
    ai_service.AI_COOLDOWN_SECONDS = 0
    ai_service.AI_RATE_LIMIT_WINDOW_SECONDS = 60
    ai_service.AI_RATE_LIMIT_MAX_REQUESTS = 2
    ai_service._LAST_REQUEST_AT.clear()
    ai_service._REQUEST_HISTORY.clear()

    assert ai_service.check_ai_rate_limit(55) == 0
    assert ai_service.check_ai_rate_limit(55) == 0
    assert ai_service.check_ai_rate_limit(55) > 0
