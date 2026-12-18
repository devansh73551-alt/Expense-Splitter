def split_equal(total: int, user_ids: list[int], payer_id: int) -> dict[int, int]:
    if len(set(user_ids)) != len(user_ids):
        raise ValueError("Duplicate participants")
    if not user_ids:
        raise ValueError("No participants")
    base = total // len(user_ids)
    leftover = total % len(user_ids)
    shares = {uid: base for uid in user_ids}
    receiver = payer_id if payer_id in shares else user_ids[0]
    shares[receiver] += leftover
    return shares


def split_exact(total: int, amounts: dict[int, int]) -> dict[int, int]:
    if any(a < 0 for a in amounts.values()):
        raise ValueError("Amounts cannot be negative")
    if sum(amounts.values()) != total:
        raise ValueError("Amounts must add up to the total")
    return amounts


def split_percent(
    total: int, percents: dict[int, int], payer_id: int
) -> dict[int, int]:
    if any(p < 0 for p in percents.values()):
        raise ValueError("Percentages cannot be negative")
    if sum(percents.values()) != 100:
        raise ValueError("Percentages must add up to 100")
    shares = {uid: total * p // 100 for uid, p in percents.items()}
    leftover = total - sum(shares.values())
    receiver = payer_id if payer_id in shares else next(iter(percents))
    shares[receiver] += leftover
    return shares
