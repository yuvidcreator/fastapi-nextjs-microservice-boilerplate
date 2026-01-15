import { NextResponse, type NextRequest } from 'next/server';

const BOT_USER_AGENTS = [
    /bot/i, /crawler/i, /spider/i, /slurp/i, /search/i, /google/i, /bing/i,
    /yandex/i, /duckduckbot/i, /baidu/i, /facebook/i, /twitter/i, /whatsapp/i,
    /telegram/i, /discord/i, /slack/i
];

export function proxy(request: NextRequest) {
    const userAgent = request.headers.get('user-agent') || '';
    const isBot = BOT_USER_AGENTS.some(pattern => pattern.test(userAgent));

    if (isBot) {
        // Return a simple 403 response or redirect
        return new NextResponse('Access denied', { status: 403 });
    }

    return NextResponse.next();
}

export const config = {
    matcher: '/((?!api|_next/static|_next/image|favicon.ico).*)', // Apply to most routes
};