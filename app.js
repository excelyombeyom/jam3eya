// دفتر الجمعية — النسخة المستقلة: نفس الشاشات ونفس المنطق ونفس الشكل،
// والبيانات في localStorage على التليفون نفسه. مفيش حسابات ومفيش سيرفر.
import * as J from './j.js';
import { h } from './ui.js';
import * as S from './screens.js';

const KEY = 'jam3eya.v1';
const TODAY = new Date();

let store = J.EMPTY;
let status = 'loading';
let state = { view: { name: 'home' }, flash: '', create: null, backup: { draft: '', confirm: false, message: '' } };
let flashTimer = null;

function readStore() {
    let raw = null;
    try {
        raw = localStorage.getItem(KEY);
    } catch (error) {
        status = 'memory';
        return J.EMPTY;
    }
    if (!raw) {
        status = 'saved';
        return J.EMPTY;
    }
    try {
        const stored = J.sanitize(JSON.parse(raw));
        status = 'saved';
        return stored;
    } catch (error) {
        status = 'invalid';
        return J.EMPTY;
    }
}

function persist(next) {
    try {
        localStorage.setItem(KEY, JSON.stringify(next));
        status = 'saved';
    } catch (error) {
        status = 'memory';
    }
}

function statusInfo() {
    if (status === 'loading') return { tone: 'wait', text: 'بيحمّل بياناتك...' };
    if (status === 'saving') return { tone: 'wait', text: 'بيحفظ...' };
    if (status === 'saved') return { tone: 'ok', text: 'محفوظ على تليفونك' };
    if (status === 'invalid') return { tone: 'bad', text: 'البيانات المحفوظة مش مقروءة. ابدأ جمعية جديدة أو ارجع نسخة احتياطية.' };
    return { tone: 'bad', text: 'مش بيتحفظ: التغييرات هتضيع لو قفلت الصفحة.' };
}

function setStore(next) {
    store = J.sanitize(next);
    persist(store);
    render();
}

function flash(text) {
    state.flash = text;
    if (flashTimer) clearTimeout(flashTimer);
    flashTimer = setTimeout(() => { state.flash = ''; render(); }, 3200);
    render();
}

function circleOf(id) {
    return store.circles.filter((item) => item.id === id)[0] ?? null;
}

function patchCircle(id, fn) {
    setStore({ ...store, circles: store.circles.map((circle) => (circle.id === id ? fn(circle) : circle)) });
}

const api = {
    home() { state.view = { name: 'home' }; render(); },
    newCircle() { state.create = freshCreate(); state.view = { name: 'new' }; render(); },
    backup() { state.backup = { draft: '', confirm: false, message: '' }; state.view = { name: 'backup' }; render(); },
    open(id) {
        const circle = circleOf(id);
        if (!circle) return;
        state.view = { name: 'circle', id, month: J.currentIndex(circle, TODAY) };
        render();
    },
    setMonth(id, month) {
        const circle = circleOf(id);
        if (!circle) return;
        state.view = { name: 'circle', id, month: clamp(month, 0, circle.members.length - 1) };
        render();
    },
    openMonth(id, index) {
        const circle = circleOf(id);
        if (!circle) return;
        state.view = { name: 'month', id, index: clamp(index, 0, circle.members.length - 1) };
        render();
    },
    moveMonth(id, index, delta) { api.openMonth(id, index + delta); },
    openMembers(id, month) { state.view = { name: 'members', id, month }; render(); },
    openSummary(id, month) { state.view = { name: 'summary', id, month }; render(); },
    moveSummary(id, month, delta) {
        const circle = circleOf(id);
        if (!circle) return;
        state.view = { name: 'summary', id, month: clamp(month + delta, 0, circle.members.length - 1) };
        render();
    },
    create(circle) {
        setStore({ ...store, circles: store.circles.concat([circle]) });
        state.view = { name: 'circle', id: circle.id, month: 0 };
        flash('الجمعية اتعملت ✓');
    },
    togglePaid(id, index, memberId) {
        const circle = circleOf(id);
        if (!circle) return;
        const key = index + ':' + memberId;
        const wasPaid = Boolean(circle.paid[key]);
        const before = J.monthView(circle, index);
        const after = wasPaid ? before.remaining + circle.amount : before.remaining - circle.amount;
        patchCircle(id, (current) => {
            const paid = { ...current.paid };
            if (wasPaid) delete paid[key];
            else paid[key] = 1;
            return { ...current, paid };
        });
        if (!wasPaid && after === 0) flash('الشهر بقى كامل ✓');
    },
    toggleGot(id, index) {
        const circle = circleOf(id);
        if (!circle) return;
        const was = Boolean(circle.got[String(index)]);
        patchCircle(id, (current) => {
            const got = { ...current.got };
            if (was) delete got[String(index)];
            else got[String(index)] = 1;
            return { ...current, got };
        });
        flash(was ? 'اتلغى تسجيل الاستلام' : 'سجلت إن القابض استلم');
    },
    moveMember(id, index, delta) {
        const circle = circleOf(id);
        if (!circle) return;
        const target = index + delta;
        if (target < 0 || target >= circle.members.length) return;
        patchCircle(id, (current) => {
            const members = current.members.slice();
            const tmp = members[index];
            members[index] = members[target];
            members[target] = tmp;
            return { ...current, members };
        });
    },
    renameMember(id, memberId, name) {
        const clean = String(name ?? '').replace(/\s+/g, ' ').trim();
        patchCircle(id, (current) => ({
            ...current,
            members: current.members.map((member) => (member.id === memberId ? { ...member, name: clean || member.name } : member)),
        }));
    },
    addMember(id) {
        patchCircle(id, (current) => ({
            ...current,
            members: current.members.concat([{ id: J.uid(), name: 'عضو ' + (current.members.length + 1) }]),
        }));
        flash('اتزاد عضو وشهر جديد');
    },
    removeMember(id, memberId) {
        patchCircle(id, (current) => {
            const members = current.members.filter((member) => member.id !== memberId);
            const paid = {};
            for (const key of Object.keys(current.paid)) {
                const [rawIndex, member] = key.split(':');
                const index = Number(rawIndex);
                if (member === memberId || index >= members.length) continue;
                paid[key] = 1;
            }
            return { ...current, members, paid };
        });
        flash('العضو اتشال');
    },
    setCreate(patch) {
        state.create = { ...state.create, ...patch, error: patch.error ?? '' };
        render();
    },
    setBackup(patch) {
        state.backup = { ...state.backup, ...patch };
        render();
    },
    restore() {
        const backup = state.backup;
        if (!backup.confirm) {
            state.backup = { ...backup, confirm: true, message: '' };
            render();
            return;
        }
        let parsed;
        try {
            parsed = JSON.parse(backup.draft);
        } catch (error) {
            state.backup = { ...backup, confirm: false, message: 'النص ده مش نسخة صالحة. اتأكد إنك نسخت كل النص.' };
            render();
            return;
        }
        const clean = J.sanitize(parsed);
        if (!clean.circles.length) {
            state.backup = { ...backup, confirm: false, message: 'النص ده مفيهوش أي جمعية. اتأكد إنك نسخت النسخة كلها.' };
            render();
            return;
        }
        state.backup = { draft: '', confirm: false, message: 'تمام، رجّعت ' + clean.circles.length + ' جمعية.' };
        setStore(clean);
    },
};

function clamp(value, min, max) {
    return Math.max(min, Math.min(value, max));
}

function freshCreate() {
    return {
        name: 'جمعية العيلة',
        amount: '500',
        count: 10,
        year: TODAY.getFullYear(),
        month: TODAY.getMonth(),
        dueDay: '5',
        names: new Array(10).fill(''),
        error: '',
    };
}

function buildBody() {
    const view = state.view;
    if (view.name === 'home') return S.HomeScreen(store, TODAY, api);
    if (view.name === 'new') return S.CreateScreen(state.create ?? freshCreate(), TODAY, api);
    if (view.name === 'backup') return S.BackupScreen(store, state.backup, api);

    const circle = circleOf(view.id);
    if (!circle) {
        return h('div', { class: 'j-card' },
            h('p', null, 'الجمعية دي مش موجودة.'),
            h('button', { type: 'button', class: 'j-btn', onclick: api.home }, 'رجوع'));
    }
    if (view.name === 'circle') {
        const month = clamp(view.month, 0, circle.members.length - 1);
        return S.CircleScreen(circle, month, TODAY, api);
    }
    if (view.name === 'month') {
        const index = clamp(view.index, 0, circle.members.length - 1);
        return S.MonthScreen(circle, index, TODAY, api);
    }
    if (view.name === 'members') return S.MembersScreen(circle, view.month, api);
    const month = clamp(view.month, 0, circle.members.length - 1);
    return S.SummaryScreen(circle, month, api);
}

function buildApp() {
    const info = statusInfo();
    return h('div', { class: 'j-app', dir: 'rtl', lang: 'ar' },
        h('div', { class: 'j-wrap' },
            state.flash ? h('div', { class: 'j-flash' }, state.flash) : null,
            buildBody(),
            h('div', { class: 'j-status ' + info.tone }, h('i'), ' ' + info.text)));
}

function render() {
    const root = document.getElementById('root');
    const active = document.activeElement;
    const key = active && active.getAttribute ? active.getAttribute('data-fkey') : null;
    let start = null;
    let end = null;
    if (active && typeof active.selectionStart === 'number') {
        start = active.selectionStart;
        end = active.selectionEnd;
    }
    root.replaceChildren(buildApp());
    if (key) {
        const next = root.querySelector('[data-fkey="' + key.replace(/"/g, '\\"') + '"]');
        if (next && typeof next.focus === 'function') {
            next.focus();
            if (start !== null && typeof next.setSelectionRange === 'function') {
                try { next.setSelectionRange(start, end); } catch (error) { /* بعض الحقول مش بتقبل */ }
            }
        }
    }
}

function boot() {
    store = readStore();
    render();
    if ('serviceWorker' in navigator) {
        window.addEventListener('load', () => {
            navigator.serviceWorker.register('./sw.js').catch(() => { /* بيشتغل عادي من غير أوفلاين */ });
        });
    }
}

boot();
