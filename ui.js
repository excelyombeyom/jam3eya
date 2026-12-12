// عناصر الواجهة الصغيرة: نفس شكل النسخة الأصلية بالحرف.

const NS = 'http://www.w3.org/2000/svg';

export function h(tag, props, ...kids) {
    const el = document.createElement(tag);
    if (props) {
        for (const [key, value] of Object.entries(props)) {
            if (value === null || value === undefined || value === false) continue;
            if (key === 'class') el.className = value;
            else if (key === 'html') el.innerHTML = value;
            else if (key === 'text') el.textContent = value;
            else if (key.startsWith('on') && typeof value === 'function') el.addEventListener(key.slice(2).toLowerCase(), value);
            else if (key === 'style' && typeof value === 'object') Object.assign(el.style, value);
            else if (key === 'value') el.value = value;
            else if (key === 'checked') el.checked = Boolean(value);
            else if (key === 'fkey') el.setAttribute('data-fkey', value);
            else el.setAttribute(key, value === true ? '' : value);
        }
    }
    for (const kid of kids.flat()) {
        if (kid === null || kid === undefined || kid === false) continue;
        el.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
    }
    return el;
}

export function icon(paths, size = 16) {
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('width', String(size));
    svg.setAttribute('height', String(size));
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');
    for (const d of paths) {
        const p = document.createElementNS(NS, 'path');
        p.setAttribute('d', d);
        svg.append(p);
    }
    return svg;
}

export const BackIcon = () => icon(['M9 6l6 6-6 6'], 20);
export const ForwardIcon = () => icon(['M15 6l-6 6 6 6'], 16);
export const CheckIcon = () => icon(['M4 12.5l5 5L20 6.5'], 16);
export const PlusIcon = () => icon(['M12 5v14M5 12h14'], 16);
export const UpIcon = () => icon(['M6 15l6-6 6 6'], 16);
export const DownIcon = () => icon(['M6 9l6 6 6-6'], 16);
export const TrashIcon = () => icon(['M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13'], 16);
export const CopyIcon = () => icon(['M9 9h11v11H9z', 'M5 15V6a2 2 0 012-2h9'], 16);
export const WalletIcon = () => icon(['M3 8a2 2 0 012-2h12a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z', 'M16 12h3'], 18);

export function Money(value, strong) {
    return h('span', { class: 'j-money' + (strong ? ' strong' : '') },
        h('bdi', null, fmtNum(value)),
        h('span', { class: 'j-cur' }, 'ج.م'));
}

export function fmtNum(n) {
    return Math.round(n).toLocaleString('en-US');
}

export function Stat(label, value, tone) {
    return h('div', { class: 'j-stat' + (tone ? ' ' + tone : '') },
        h('span', { class: 'j-stat-lbl' }, label),
        h('span', { class: 'j-stat-val' }, Money(value)));
}

export function Bar(value, max) {
    const pct = max > 0 ? Math.max(0, Math.min(100, Math.round((value / max) * 100))) : 0;
    const wrap = h('div', { class: 'j-bar', role: 'img', 'aria-label': 'اتقبض ' + pct + ' في المية من الشهر' });
    const fill = h('i');
    fill.style.width = pct + '%';
    wrap.append(fill);
    return wrap;
}

export function Head(title, sub, onBack) {
    return h('div', { class: 'j-head' },
        onBack ? h('button', { type: 'button', class: 'j-back', 'aria-label': 'رجوع', onclick: onBack }, BackIcon()) : null,
        h('div', { class: 'j-head-text' },
            h('h2', null, title),
            sub ? h('p', null, sub) : null));
}

export function Note(tone, text) {
    return h('div', { class: 'j-note-box' + (tone ? ' ' + tone : '') }, text);
}

export async function copyText(text) {
    try {
        await navigator.clipboard.writeText(text);
        return true;
    } catch (error) {
        try {
            const area = document.createElement('textarea');
            area.value = text;
            area.setAttribute('readonly', '');
            area.style.position = 'fixed';
            area.style.opacity = '0';
            document.body.append(area);
            area.select();
            const ok = document.execCommand('copy');
            area.remove();
            return ok;
        } catch (inner) {
            return false;
        }
    }
}

export function CopyButton(text, label) {
    const button = h('button', { type: 'button', class: 'j-btn' }, CopyIcon(), h('span', null, label));
    const note = h('span', { class: 'j-copied', role: 'status' });
    button.addEventListener('click', async () => {
        const ok = await copyText(text);
        note.textContent = ok ? 'اتنسخ ✓' : 'مقدرتش أنسخ، حدد النص وانسخه بإيدك';
    });
    const wrap = h('span', { class: 'j-copywrap' }, button, note);
    return wrap;
}
