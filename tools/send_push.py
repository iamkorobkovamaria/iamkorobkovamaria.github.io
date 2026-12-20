#!/usr/bin/env python3
"""Send FCM push notifications via Firebase Admin SDK."""

import argparse
import json
import os
import sys
from pathlib import Path

DEFAULT_SITE_URL = "https://iamkorobkovamaria.github.io/"
MAX_BATCH_SIZE = 500


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Отправка push-уведомлений через Firebase Cloud Messaging (HTTP v1)."
    )
    parser.add_argument(
        "--service-account",
        default=(
            os.environ.get("FIREBASE_SERVICE_ACCOUNT")
            or os.environ.get("GOOGLE_APPLICATION_CREDENTIALS")
            or ""
        ),
        help=(
            "JSON сервисного аккаунта Firebase "
            "(или переменная FIREBASE_SERVICE_ACCOUNT / GOOGLE_APPLICATION_CREDENTIALS)"
        ),
    )
    parser.add_argument(
        "--token",
        action="append",
        default=[],
        help="FCM-токен; можно повторять несколько раз",
    )
    parser.add_argument(
        "--tokens-file",
        default="",
        help="Файл со списком токенов (JSON-массив или по одному в строке)",
    )
    parser.add_argument(
        "--all",
        action="store_true",
        help="Взять все токены из Firestore-коллекции push_tokens",
    )
    parser.add_argument(
        "--topic",
        default="",
        help="Отправить в тему FCM (не вместе с --token/--all)",
    )
    parser.add_argument(
        "--title",
        default="Тестовое уведомление",
        help="Заголовок уведомления",
    )
    parser.add_argument(
        "--body",
        default="Проверка push-уведомлений",
        help="Текст уведомления",
    )
    parser.add_argument(
        "--link",
        default=DEFAULT_SITE_URL,
        help=f"Ссылка при клике (по умолчанию {DEFAULT_SITE_URL})",
    )
    return parser.parse_args()


def resolve_service_account_path(args: argparse.Namespace) -> Path:
    if not args.service_account:
        raise ValueError(
            "Укажите JSON сервисного аккаунта: --service-account /path/file.json "
            "или переменную FIREBASE_SERVICE_ACCOUNT"
        )
    return Path(args.service_account).expanduser().resolve()


def read_tokens_file(file_path: str) -> list[str]:
    text = Path(file_path).expanduser().resolve().read_text(encoding="utf-8").strip()
    if not text:
        return []
    if text.startswith("["):
        parsed = json.loads(text)
        if not isinstance(parsed, list):
            raise ValueError("Файл токенов должен содержать JSON-массив строк")
        return [str(item) for item in parsed]
    return [
        line.strip()
        for line in text.splitlines()
        if line.strip() and not line.strip().startswith("#")
    ]


def unique_tokens(tokens: list[str]) -> list[str]:
    result: list[str] = []
    seen: set[str] = set()
    for token in tokens:
        value = str(token or "").strip()
        if value and value not in seen:
            seen.add(value)
            result.append(value)
    return result


def build_message_kwargs(args: argparse.Namespace, messaging) -> dict:
    kwargs = {
        "notification": messaging.Notification(title=args.title, body=args.body),
        "webpush": messaging.WebpushConfig(
            notification=messaging.WebpushNotification(
                title=args.title,
                body=args.body,
            ),
            fcm_options=(
                messaging.WebpushFCMOptions(link=args.link) if args.link else None
            ),
        ),
        "android": messaging.AndroidConfig(priority="high"),
    }
    if args.link:
        kwargs["data"] = {"url": args.link}
    return kwargs


def main() -> int:
    args = parse_args()

    has_tokens = bool(args.token) or bool(args.tokens_file) or args.all
    if not args.topic and not has_tokens:
        print("Укажите --token, --tokens-file, --all или --topic.", file=sys.stderr)
        return 1
    if args.topic and has_tokens:
        print("--topic нельзя сочетать с --token, --tokens-file или --all.", file=sys.stderr)
        return 1

    try:
        import firebase_admin
        from firebase_admin import credentials, firestore, messaging
    except ImportError:
        print(
            "Не установлены зависимости. Выполните: pip install -r tools/requirements.txt",
            file=sys.stderr,
        )
        return 1

    try:
        service_account_path = resolve_service_account_path(args)
    except ValueError as error:
        print(str(error), file=sys.stderr)
        return 1

    try:
        firebase_admin.initialize_app(credentials.Certificate(str(service_account_path)))
    except Exception as error:  # noqa: BLE001 - show a clear CLI error
        print(f"Не удалось инициализировать Firebase Admin: {error}", file=sys.stderr)
        return 1

    kwargs = build_message_kwargs(args, messaging)

    if args.topic:
        message = messaging.Message(topic=args.topic, **kwargs)
        try:
            message_id = messaging.send(message)
        except Exception as error:  # noqa: BLE001 - show a clear CLI error
            print(f"Ошибка отправки в тему: {error}", file=sys.stderr)
            return 1
        print(f"Отправлено в тему {args.topic}: {message_id}")
        return 0

    tokens = list(args.token)
    if args.tokens_file:
        tokens.extend(read_tokens_file(args.tokens_file))

    db = firestore.client()
    if args.all:
        for doc in db.collection("push_tokens").stream():
            data = doc.to_dict() or {}
            tokens.append(data.get("token") or doc.id)

    tokens = unique_tokens(tokens)
    if not tokens:
        print("Не найдено ни одного FCM-токена.", file=sys.stderr)
        return 1

    success_count = 0
    failure_count = 0

    for start in range(0, len(tokens), MAX_BATCH_SIZE):
        batch = tokens[start : start + MAX_BATCH_SIZE]
        message = messaging.MulticastMessage(tokens=batch, **kwargs)
        try:
            response = messaging.send_each_for_multicast(message)
        except Exception as error:  # noqa: BLE001 - show a clear CLI error
            print(f"Ошибка отправки: {error}", file=sys.stderr)
            return 1

        success_count += response.success_count
        failure_count += response.failure_count

        for token, item in zip(batch, response.responses):
            if not item.success:
                print(
                    f"Ошибка для токена {token[:16]}…: {item.exception}",
                    file=sys.stderr,
                )

    print(
        f"Готово: успешно {success_count}, ошибок {failure_count} "
        f"(всего токенов: {len(tokens)})"
    )
    return 0 if success_count > 0 else 1


if __name__ == "__main__":
    sys.exit(main())
