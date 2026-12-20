#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const DEFAULT_SITE_URL = 'https://iamkorobkovamaria.github.io/';
const MAX_BATCH_SIZE = 500;

function printHelp() {
    console.log(`Отправка push-уведомлений через Firebase Cloud Messaging (HTTP v1).

Использование:
  node tools/send_push.js --token <FCM_TOKEN> [--title "..."] [--body "..."]
  node tools/send_push.js --all [--title "..."] [--body "..."]
  node tools/send_push.js --topic <TOPIC> [--title "..."] [--body "..."]

Параметры:
  --service-account <path>  JSON сервисного аккаунта Firebase
                            (или переменная FIREBASE_SERVICE_ACCOUNT / GOOGLE_APPLICATION_CREDENTIALS)
  --token <token>           FCM-токен; можно повторять несколько раз
  --tokens-file <path>      Файл со списком токенов (JSON-массив или по одному в строке)
  --all                     Взять все токены из Firestore-коллекции push_tokens
  --topic <name>            Отправить в тему FCM (не вместе с --token/--all)
  --title <text>            Заголовок уведомления
  --body <text>             Текст уведомления
  --link <url>              Ссылка при клике (по умолчанию ${DEFAULT_SITE_URL})
  -h, --help                Показать эту справку

Перед запуском установите зависимости: npm install`);
}

function parseArgs(argv) {
    const args = {
        serviceAccount: '',
        tokens: [],
        tokensFile: '',
        all: false,
        topic: '',
        title: 'Тестовое уведомление',
        body: 'Проверка push-уведомлений',
        link: DEFAULT_SITE_URL,
        help: false
    };

    for (let i = 0; i < argv.length; i += 1) {
        const arg = argv[i];
        const readValue = function () {
            if (i + 1 >= argv.length) {
                throw new Error('Не указано значение для ' + arg);
            }
            i += 1;
            return argv[i];
        };

        switch (arg) {
            case '-h':
            case '--help':
                args.help = true;
                break;
            case '--service-account':
                args.serviceAccount = readValue();
                break;
            case '--token':
                args.tokens.push(readValue());
                break;
            case '--tokens-file':
                args.tokensFile = readValue();
                break;
            case '--all':
                args.all = true;
                break;
            case '--topic':
                args.topic = readValue();
                break;
            case '--title':
                args.title = readValue();
                break;
            case '--body':
                args.body = readValue();
                break;
            case '--link':
                args.link = readValue();
                break;
            default:
                throw new Error('Неизвестный аргумент: ' + arg);
        }
    }

    return args;
}

function resolveServiceAccountPath(args) {
    const candidate =
        args.serviceAccount ||
        process.env.FIREBASE_SERVICE_ACCOUNT ||
        process.env.GOOGLE_APPLICATION_CREDENTIALS ||
        '';

    if (!candidate) {
        throw new Error(
            'Укажите JSON сервисного аккаунта: --service-account /path/file.json ' +
            'или переменную FIREBASE_SERVICE_ACCOUNT'
        );
    }

    return path.resolve(candidate);
}

function readTokensFile(filePath) {
    const absolutePath = path.resolve(filePath);
    const text = fs.readFileSync(absolutePath, 'utf8').trim();
    if (!text) {
        return [];
    }

    if (text.startsWith('[')) {
        const parsed = JSON.parse(text);
        if (!Array.isArray(parsed)) {
            throw new Error('Файл токенов должен содержать JSON-массив строк');
        }
        return parsed.map(String);
    }

    return text
        .split(/\r?\n/)
        .map(function (line) { return line.trim(); })
        .filter(function (line) { return line && !line.startsWith('#'); });
}

async function loadTokensFromFirestore(db) {
    const snapshot = await db.collection('push_tokens').get();
    return snapshot.docs
        .map(function (doc) {
            const data = doc.data() || {};
            return data.token || doc.id;
        })
        .filter(Boolean);
}

function uniqueTokens(tokens) {
    return Array.from(new Set(tokens.map(function (token) {
        return String(token || '').trim();
    }).filter(Boolean)));
}

function buildMessageBase(args) {
    const base = {
        notification: {
            title: args.title,
            body: args.body
        },
        webpush: {
            notification: {
                title: args.title,
                body: args.body
            }
        },
        android: {
            priority: 'high'
        }
    };

    if (args.link) {
        base.webpush.fcmOptions = { link: args.link };
        base.data = { url: args.link };
    }

    return base;
}

async function main() {
    let args;
    try {
        args = parseArgs(process.argv.slice(2));
    } catch (error) {
        console.error(error.message);
        console.error('Запустите с --help для справки.');
        return 1;
    }

    if (args.help) {
        printHelp();
        return 0;
    }

    const hasTokens = args.tokens.length > 0 || Boolean(args.tokensFile) || args.all;
    if (!args.topic && !hasTokens) {
        console.error('Укажите --token, --tokens-file, --all или --topic.');
        return 1;
    }
    if (args.topic && hasTokens) {
        console.error('--topic нельзя сочетать с --token, --tokens-file или --all.');
        return 1;
    }

    let admin;
    try {
        admin = require('firebase-admin');
    } catch (error) {
        if (error && error.code === 'MODULE_NOT_FOUND') {
            console.error('Не установлены зависимости. Выполните: npm install');
            return 1;
        }
        throw error;
    }

    const serviceAccountPath = resolveServiceAccountPath(args);
    const serviceAccount = JSON.parse(fs.readFileSync(serviceAccountPath, 'utf8'));
    admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
        projectId: serviceAccount.project_id || undefined
    });

    const messaging = admin.messaging();
    const base = buildMessageBase(args);

    if (args.topic) {
        const messageId = await messaging.send(Object.assign({ topic: args.topic }, base));
        console.log('Отправлено в тему ' + args.topic + ': ' + messageId);
        return 0;
    }

    const db = admin.firestore();
    let tokens = args.tokens.slice();
    if (args.tokensFile) {
        tokens = tokens.concat(readTokensFile(args.tokensFile));
    }
    if (args.all) {
        tokens = tokens.concat(await loadTokensFromFirestore(db));
    }
    tokens = uniqueTokens(tokens);

    if (tokens.length === 0) {
        console.error('Не найдено ни одного FCM-токена.');
        return 1;
    }

    let successCount = 0;
    let failureCount = 0;

    for (let start = 0; start < tokens.length; start += MAX_BATCH_SIZE) {
        const batch = tokens.slice(start, start + MAX_BATCH_SIZE);
        const response = await messaging.sendEachForMulticast(
            Object.assign({ tokens: batch }, base)
        );

        successCount += response.successCount;
        failureCount += response.failureCount;

        response.responses.forEach(function (item, index) {
            if (!item.success) {
                const reason = item.error ? item.error.message : 'неизвестная ошибка';
                console.error(
                    'Ошибка для токена ' + batch[index].slice(0, 16) +
                    '…: ' + reason
                );
            }
        });
    }

    console.log(
        'Готово: успешно ' + successCount + ', ошибок ' + failureCount +
        ' (всего токенов: ' + tokens.length + ')'
    );

    return successCount > 0 ? 0 : 1;
}

main()
    .then(function (code) {
        process.exitCode = code;
    })
    .catch(function (error) {
        console.error('Ошибка отправки: ' + (error && error.message ? error.message : error));
        process.exitCode = 1;
    });
