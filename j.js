// بيانات وحساب دفتر الجمعية. نفس منطق النسخة الأصلية بالحرف: كل رقم بيتحسب من هنا،
// ومفيش أي رقم بيتكتب بالإيد.

export const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

export const EMPTY = { v: 1, circles: [] };

export function uid() {
    return 'm' + Math.random().toString(36).slice(2, 9);
}

export function newCircleId() {
    return 'c' + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-3);
}

export const fmt = (n) => Math.round(n).toLocaleString('en-US');
export const money = (n) => fmt(n) + ' ج.م';

export function pad2(n) {
    return String(n).padStart(2, '0');
}

export function monthKey(y, m) {
    return String(y) + '-' + pad2(m + 1);
}

export function parseStart(start) {
    const hit = /^(\d{4})-(\d{2})$/.exec(start || '');
    const now = new Date();
    if (!hit) return { y: now.getFullYear(), m: now.getMonth() };
    const m = Number(hit[2]) - 1;
    return { y: Number(hit[1]), m: m >= 0 && m < 12 ? m : 0 };
}

export function monthAt(c, index) {
    const s = parseStart(c.start);
    const total = s.y * 12 + s.m + index;
    return { y: Math.floor(total / 12), m: ((total % 12) + 12) % 12 };
}

export function monthName(c, index) {
    const at = monthAt(c, index);
    return MONTHS[at.m] + ' ' + at.y;
}

export function monthsCount(c) {
    return c.members.length;
}

export function monthView(c, index) {
    const n = c.members.length;
    const at = monthAt(c, index);
    const expected = c.amount * n;
    const paid = [];
    const unpaid = [];
    for (const member of c.members) {
        if (c.paid[index + ':' + member.id]) paid.push(member);
        else unpaid.push(member);
    }
    const collected = paid.length * c.amount;
    return {
        index,
        y: at.y,
        m: at.m,
        collector: c.members[index] ?? null,
        expected,
        collected,
        remaining: expected - collected,
        paid,
        unpaid,
        received: Boolean(c.got[String(index)]),
        complete: expected > 0 && collected === expected,
    };
}

export function memberStats(c) {
    const n = c.members.length;
    const pot = c.amount * n;
    return c.members.map((member, order) => {
        let paidMonths = 0;
        for (let i = 0; i < n; i += 1) if (c.paid[i + ':' + member.id]) paidMonths += 1;
        const paidTotal = paidMonths * c.amount;
        const collected = c.got[String(order)] ? pot : 0;
        return { member, order, paidMonths, paidTotal, collected, balance: paidTotal - collected };
    });
}

export function circleTotals(c) {
    const n = c.members.length;
    const expectedMonth = c.amount * n;
    let collectedAll = 0;
    let paidCount = 0;
    let receivedAll = 0;
    let receivedCount = 0;
    for (let i = 0; i < n; i += 1) {
        const v = monthView(c, i);
        collectedAll += v.collected;
        paidCount += v.paid.length;
        if (v.received) {
            receivedAll += expectedMonth;
            receivedCount += 1;
        }
    }
    const balances = memberStats(c).reduce((sum, s) => sum + s.balance, 0);
    return {
        n,
        expectedMonth,
        expectedAll: expectedMonth * n,
        collectedAll,
        paidCount,
        receivedAll,
        receivedCount,
        held: collectedAll - receivedAll,
        balances,
    };
}

/** الشهر اللي إحنا فيه دلوقتي، مقصوص على مدة الجمعية */
export function currentIndex(c, today) {
    const s = parseStart(c.start);
    const n = c.members.length;
    const diff = (today.getFullYear() - s.y) * 12 + (today.getMonth() - s.m);
    if (diff < 0) return 0;
    if (diff > n - 1) return n - 1;
    return diff;
}

export function dueInfo(c, index, today) {
    const at = monthAt(c, index);
    const day = Math.min(Math.max(Math.round(c.dueDay) || 1, 1), 28);
    const due = new Date(at.y, at.m, day);
    const from = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    return { day, month: at.m, days: Math.round((due.getTime() - from.getTime()) / 86400000) };
}

/** أول شهر لسه فيه ناس مدفعتش، أو آخر شهر لو كله خلص */
export function firstOpenIndex(c) {
    const n = c.members.length;
    for (let i = 0; i < n; i += 1) if (!monthView(c, i).complete) return i;
    return Math.max(0, n - 1);
}

export function hasStarted(c) {
    return Object.keys(c.paid).length > 0 || Object.keys(c.got).length > 0;
}

export function hasReceived(c) {
    return Object.keys(c.got).length > 0;
}

/** نص الملخص اللي بيتبعت في جروب الواتساب */
export function summaryText(c, index) {
    const v = monthView(c, index);
    const lines = [];
    lines.push(c.name + ' — ' + monthName(c, index));
    lines.push('المبلغ الشهري: ' + money(c.amount) + ' للفرد');
    lines.push('المفروض يتجمع: ' + money(v.expected));
    lines.push('اللي اتجمع: ' + money(v.collected));
    lines.push('الناقص: ' + (v.remaining > 0 ? money(v.remaining) : 'ولا حاجة — الشهر كامل'));
    if (v.collector) lines.push('بيقبض الشهر ده: ' + v.collector.name);
    lines.push('');
    if (v.paid.length) lines.push('دفعوا (' + v.paid.length + '): ' + v.paid.map((m) => m.name).join('، '));
    if (v.unpaid.length) lines.push('لسه مدفعوش (' + v.unpaid.length + '): ' + v.unpaid.map((m) => m.name).join('، '));
    else lines.push('كل الأعضاء دفعوا ✓');
    lines.push('');
    lines.push('ميعاد الدفع: ' + c.dueDay + ' من الشهر');
    return lines.join('\n');
}

const clean = (value, max) => String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, max);

export function sanitize(raw) {
    const out = { v: 1, circles: [] };
    if (!raw || typeof raw !== 'object') return out;
    const list = raw.circles;
    if (!Array.isArray(list)) return out;
    for (const item of list) {
        if (!item || typeof item !== 'object') continue;
        const c = item;
        if (!Array.isArray(c.members)) continue;
        const members = [];
        for (const rawMember of c.members) {
            if (!rawMember || typeof rawMember !== 'object') continue;
            const member = rawMember;
            if (typeof member.id !== 'string' || !member.id) continue;
            members.push({ id: member.id.slice(0, 40), name: clean(member.name, 40) });
        }
        if (members.length < 2) continue;
        const n = members.length;
        const ids = new Set(members.map((m) => m.id));
        const amount = Math.round(Number(c.amount));
        const paid = {};
        const got = {};
        if (c.paid && typeof c.paid === 'object') {
            for (const key of Object.keys(c.paid)) {
                const [rawIndex, id] = key.split(':');
                const index = Number(rawIndex);
                if (!Number.isInteger(index) || index < 0 || index >= n) continue;
                if (!ids.has(id)) continue;
                if (!c.paid[key]) continue;
                paid[index + ':' + id] = 1;
            }
        }
        if (c.got && typeof c.got === 'object') {
            for (const key of Object.keys(c.got)) {
                const index = Number(key);
                if (!Number.isInteger(index) || index < 0 || index >= n) continue;
                if (!c.got[key]) continue;
                got[String(index)] = 1;
            }
        }
        const start = /^\d{4}-\d{2}$/.test(String(c.start ?? '')) ? String(c.start) : monthKey(new Date().getFullYear(), new Date().getMonth());
        out.circles.push({
            id: typeof c.id === 'string' && c.id ? c.id : newCircleId(),
            name: clean(c.name, 60) || 'جمعية',
            amount: Number.isFinite(amount) && amount > 0 ? Math.min(amount, 100000000) : 100,
            dueDay: Math.min(Math.max(Math.round(Number(c.dueDay)) || 1, 1), 28),
            start,
            members,
            paid,
            got,
            createdAt: typeof c.createdAt === 'string' ? c.createdAt : new Date().toISOString(),
        });
    }
    return out;
}
