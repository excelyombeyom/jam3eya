// الشاشات: نفس شاشات النسخة الأصلية، بنفس النصوص وبنفس الترتيب.
import * as J from './j.js';
import {
    Bar, CheckIcon, CopyButton, DownIcon, ForwardIcon, Head, Money, Note, PlusIcon,
    Stat, TrashIcon, UpIcon, WalletIcon, fmtNum, h,
} from './ui.js';

export function HomeScreen(store, today, api) {
    const circles = store.circles;
    const body = circles.length === 0
        ? h('div', { class: 'j-card j-empty' },
            h('div', { class: 'j-empty-icon' }, WalletIcon()),
            h('h3', null, 'لسه مفيش جمعية'),
            h('p', null, 'اعمل جمعيتك الأولى: اكتب المبلغ الشهري وعدد الأفراد، وبعدها اكتب أسماءهم بترتيب القبض.'),
            h('button', { type: 'button', class: 'j-btn primary big', onclick: api.newCircle }, PlusIcon(), ' اعمل جمعية'))
        : h('div', { class: 'j-list' },
            circles.map((circle) => {
                const index = J.currentIndex(circle, today);
                const view = J.monthView(circle, index);
                return h('button', { type: 'button', class: 'j-circle-card', onclick: () => api.open(circle.id) },
                    h('div', { class: 'j-cc-top' }, h('b', null, circle.name), ForwardIcon()),
                    h('div', { class: 'j-cc-meta' }, circle.members.length + ' أفراد · ', Money(circle.amount), ' في الشهر'),
                    h('div', { class: 'j-cc-now' },
                        h('span', { class: 'j-cc-month' }, J.monthName(circle, index)),
                        h('span', { class: 'j-chip ' + (view.complete ? 'ok' : 'warn') },
                            view.complete ? 'الشهر كامل' : view.paid.length + ' من ' + circle.members.length + ' دفعوا')));
            }),
            h('button', { type: 'button', class: 'j-btn big wide', onclick: api.newCircle }, PlusIcon(), ' جمعية جديدة'));

    return h('div', null,
        h('div', { class: 'j-hero' },
            h('h1', null, 'دفتر الجمعية'),
            h('p', null, 'مين دفع، مين لسه، ومين بيقبض الشهر ده. كل الأرقام محسوبة لوحدها، وبتتسجل على تليفونك.')),
        body,
        h('div', { class: 'j-homefoot' },
            h('button', { type: 'button', class: 'j-link', onclick: api.backup }, 'نسخة احتياطية من البيانات')));
}

function resize(names, count) {
    const next = names.slice(0, count);
    while (next.length < count) next.push('');
    return next;
}

export function CreateScreen(draft, today, api) {
    const set = (patch) => api.setCreate(patch);
    const amountNum = Math.round(Number(draft.amount));
    const pot = Number.isFinite(amountNum) && amountNum > 0 ? amountNum * draft.count : 0;
    const total = pot * draft.count;
    const start = J.monthKey(draft.year, draft.month);
    const meta = { id: 'draft', name: draft.name, amount: Number.isFinite(amountNum) ? amountNum : 0, dueDay: Number(draft.dueDay) || 1, start, members: [], paid: {}, got: {}, createdAt: '' };
    const lastMonth = J.monthName({ ...meta, members: draft.names.map((_, i) => ({ id: 'x' + i, name: '' })) }, Math.max(0, draft.count - 1));

    const setCountSafe = (value) => {
        const next = Math.max(2, Math.min(40, Math.round(value) || 2));
        set({ count: next, names: resize(draft.names, next) });
    };

    const moveName = (index, delta) => {
        const target = index + delta;
        if (target < 0 || target >= draft.names.length) return;
        const names = draft.names.slice();
        const tmp = names[index];
        names[index] = names[target];
        names[target] = tmp;
        set({ names });
    };

    const submit = () => {
        if (!Number.isFinite(amountNum) || amountNum <= 0) { set({ error: 'اكتب مبلغ شهري أكبر من صفر.' }); return; }
        const day = Math.round(Number(draft.dueDay));
        if (!Number.isFinite(day) || day < 1 || day > 28) { set({ error: 'يوم الدفع لازم يكون من 1 لـ 28.' }); return; }
        if (draft.count < 2) { set({ error: 'الجمعية محتاجة فردين على الأقل.' }); return; }
        const members = draft.names.map((item, index) => ({ id: J.uid(), name: item.trim() || 'عضو ' + (index + 1) }));
        api.create({
            id: J.newCircleId(),
            name: draft.name.trim() || 'جمعية',
            amount: amountNum,
            dueDay: day,
            start,
            members,
            paid: {},
            got: {},
            createdAt: new Date().toISOString(),
        });
    };

    const yearOptions = [today.getFullYear() - 1, today.getFullYear(), today.getFullYear() + 1, today.getFullYear() + 2, today.getFullYear() + 3];

    return h('div', null,
        Head('جمعية جديدة', 'اكتب البيانات وحدد ترتيب القبض', api.home),
        h('div', { class: 'j-card' },
            h('h3', { class: 'j-card-title' }, 'بيانات الجمعية'),
            h('div', { class: 'j-field' },
                h('label', { for: 'j-name' }, 'اسم الجمعية'),
                h('input', { id: 'j-name', fkey: 'c-name', type: 'text', value: draft.name, placeholder: 'جمعية العيلة', oninput: (e) => set({ name: e.target.value }) })),
            h('div', { class: 'j-grid2' },
                h('div', { class: 'j-field' },
                    h('label', { for: 'j-amount' }, 'المبلغ الشهري للفرد'),
                    h('div', { class: 'j-input-suffix' },
                        h('input', { id: 'j-amount', fkey: 'c-amount', type: 'number', inputmode: 'numeric', min: '1', value: draft.amount, oninput: (e) => set({ amount: e.target.value }) }),
                        h('span', null, 'ج.م'))),
                h('div', { class: 'j-field' },
                    h('label', { for: 'j-due' }, 'يوم الدفع في الشهر'),
                    h('input', { id: 'j-due', fkey: 'c-due', type: 'number', inputmode: 'numeric', min: '1', max: '28', value: draft.dueDay, oninput: (e) => set({ dueDay: e.target.value }) }))),
            h('div', { class: 'j-field' },
                h('label', { for: 'j-count' }, 'عدد الأفراد'),
                h('div', { class: 'j-stepper' },
                    h('button', { type: 'button', 'aria-label': 'أقل', onclick: () => setCountSafe(draft.count - 1) }, '−'),
                    h('input', { id: 'j-count', fkey: 'c-count', type: 'number', inputmode: 'numeric', min: '2', max: '40', value: String(draft.count), oninput: (e) => setCountSafe(Number(e.target.value)) }),
                    h('button', { type: 'button', 'aria-label': 'أكتر', onclick: () => setCountSafe(draft.count + 1) }, PlusIcon())),
                h('div', { class: 'j-help' }, 'عدد الأفراد هو نفسه عدد الشهور، وكل شهر بيقبضه فرد واحد.')),
            h('div', { class: 'j-grid2' },
                h('div', { class: 'j-field' },
                    h('label', { for: 'j-month' }, 'أول شهر'),
                    h('select', { id: 'j-month', fkey: 'c-month', onchange: (e) => set({ month: Number(e.target.value) }) },
                        J.MONTHS.map((label, index) => h('option', { value: String(index), selected: index === draft.month ? true : null }, label)))),
                h('div', { class: 'j-field' },
                    h('label', { for: 'j-year' }, 'السنة'),
                    h('select', { id: 'j-year', fkey: 'c-year', onchange: (e) => set({ year: Number(e.target.value) }) },
                        yearOptions.map((value) => h('option', { value: String(value), selected: value === draft.year ? true : null }, String(value))))))),
        h('div', { class: 'j-card j-preview' },
            h('h3', { class: 'j-card-title' }, 'الحساب قبل ما تبدأ'),
            h('div', { class: 'j-kv' }, h('span', null, 'كل شهر بيتجمع'), h('b', null, Money(pot))),
            h('div', { class: 'j-kv' }, h('span', null, 'إجمالي الجمعية كلها'), h('b', null, Money(total))),
            h('div', { class: 'j-kv' }, h('span', null, 'المدة'), h('b', null, draft.count + ' شهور — من ' + J.monthName(meta, 0) + ' لـ ' + lastMonth)),
            h('div', { class: 'j-kv' }, h('span', null, 'ميعاد الدفع'), h('b', null, 'يوم ' + (draft.dueDay || '—') + ' من كل شهر'))),
        h('div', { class: 'j-card' },
            h('div', { class: 'j-cardhead' },
                h('h3', { class: 'j-card-title' }, 'الأعضاء وترتيب القبض'),
                h('span', { class: 'j-sub' }, 'الأول بيقبض أول شهر')),
            h('div', { class: 'j-rows' },
                draft.names.map((value, index) => h('div', { class: 'j-ordrow' },
                    h('span', { class: 'j-ord' }, String(index + 1)),
                    h('div', { class: 'j-ordmain' },
                        h('input', {
                            type: 'text', value, fkey: 'c-name-' + index, placeholder: 'عضو ' + (index + 1),
                            'aria-label': 'اسم العضو ' + (index + 1),
                            oninput: (e) => { const names = draft.names.slice(); names[index] = e.target.value; set({ names }); },
                        }),
                        h('span', { class: 'j-ordmonth' }, 'بيقبض ' + J.monthName(meta, index))),
                    h('div', { class: 'j-ordbtns' },
                        h('button', { type: 'button', 'aria-label': 'طلّع فوق', disabled: index === 0 ? true : null, onclick: () => moveName(index, -1) }, UpIcon()),
                        h('button', { type: 'button', 'aria-label': 'نزّل تحت', disabled: index === draft.names.length - 1 ? true : null, onclick: () => moveName(index, 1) }, DownIcon())))))),
        draft.error ? Note('warn', draft.error) : null,
        h('div', { class: 'j-footbtns' },
            h('button', { type: 'button', class: 'j-btn primary big', onclick: submit }, 'ابدأ الجمعية'),
            h('button', { type: 'button', class: 'j-btn ghost big', onclick: api.home }, 'إلغاء')));
}

export function CircleScreen(circle, month, today, api) {
    const n = circle.members.length;
    const view = J.monthView(circle, month);
    const totals = J.circleTotals(circle);
    const stats = J.memberStats(circle);
    const due = J.dueInfo(circle, month, today);
    const isThisMonth = view.y === today.getFullYear() && view.m === today.getMonth();
    let doneMonths = 0;
    for (let i = 0; i < n; i += 1) if (J.monthView(circle, i).complete) doneMonths += 1;

    let reminder;
    if (view.remaining === 0) reminder = { tone: 'ok', text: 'الشهر ده كامل — كل الفلوس اتقبضت.' };
    else if (isThisMonth && due.days > 0) reminder = { tone: 'warn', text: 'ميعاد الدفع يوم ' + due.day + ' — فاضل ' + due.days + ' يوم. لسه ناقص ' + J.money(view.remaining) + '.' };
    else if (isThisMonth && due.days === 0) reminder = { tone: 'warn', text: 'ميعاد الدفع النهارده. لسه ناقص ' + J.money(view.remaining) + '.' };
    else if (isThisMonth) reminder = { tone: 'warn', text: 'الميعاد فات من ' + Math.abs(due.days) + ' يوم. لسه ناقص ' + J.money(view.remaining) + '.' };
    else reminder = { tone: 'plain', text: 'ميعاد الدفع في الشهر ده: يوم ' + due.day + '.' };

    return h('div', null,
        Head(circle.name, circle.members.length + ' أفراد · ' + J.money(circle.amount) + ' في الشهر · يوم ' + circle.dueDay, api.home),
        h('div', { class: 'j-card j-monthcard' },
            h('div', { class: 'j-monthhead' },
                h('div', null,
                    h('span', { class: 'j-lbl' }, 'الشهر المعروض'),
                    h('div', { class: 'j-monthtitle' }, J.monthName(circle, month)),
                    h('span', { class: 'j-sub' }, 'الشهر ' + (month + 1) + ' من ' + n)),
                h('div', { class: 'j-monthnav' },
                    h('button', { type: 'button', 'aria-label': 'الشهر اللي فات', disabled: month === 0 ? true : null, onclick: () => api.setMonth(circle.id, month - 1) }, '›'),
                    h('button', { type: 'button', 'aria-label': 'الشهر اللي جاي', disabled: month === n - 1 ? true : null, onclick: () => api.setMonth(circle.id, month + 1) }, '‹'))),
            h('div', { class: 'j-collector' },
                h('span', { class: 'j-lbl' }, 'بيقبض الشهر ده'),
                h('div', { class: 'j-collector-row' },
                    h('b', null, view.collector ? view.collector.name : '—'),
                    Money(view.expected, true)),
                h('span', { class: 'j-chip ' + (view.received ? 'ok' : 'warn') }, view.received ? 'استلم المبلغ' : 'لسه ما استلمش')),
            h('div', { class: 'j-stats3' },
                Stat('المفروض', view.expected),
                Stat('اللي اتقبض', view.collected, 'ok'),
                Stat('الناقص', view.remaining, view.remaining > 0 ? 'bad' : 'ok')),
            Bar(view.collected, view.expected),
            h('div', { class: 'j-remind ' + reminder.tone }, reminder.text),
            h('button', { type: 'button', class: 'j-btn primary big wide', onclick: () => api.openMonth(circle.id, month) }, 'سجّل دفعات ' + J.monthName(circle, month))),
        h('div', { class: 'j-card' },
            h('div', { class: 'j-cardhead' },
                h('h3', { class: 'j-card-title' }, 'الشهور'),
                h('span', { class: 'j-sub' }, doneMonths + ' من ' + n + ' خلصوا')),
            h('div', { class: 'j-rows' },
                circle.members.map((_, index) => {
                    const item = J.monthView(circle, index);
                    return h('button', { type: 'button', class: 'j-row' + (index === month ? ' on' : ''), onclick: () => api.openMonth(circle.id, index) },
                        h('span', { class: 'j-ord' }, String(index + 1)),
                        h('span', { class: 'j-rmain' }, h('b', null, J.monthName(circle, index)), h('span', null, item.collector ? item.collector.name : '—')),
                        h('span', { class: 'j-rstate ' + (item.complete ? 'ok' : item.collected > 0 ? 'part' : 'none') },
                            item.complete ? h('span', { class: 'j-inline' }, CheckIcon(), ' كامل') : item.paid.length + ' من ' + n),
                        ForwardIcon());
                }))),
        h('div', { class: 'j-card' },
            h('div', { class: 'j-cardhead' },
                h('h3', { class: 'j-card-title' }, 'الأعضاء'),
                h('button', { type: 'button', class: 'j-link', onclick: () => api.openMembers(circle.id, month) }, 'تعديل الأسماء والترتيب')),
            h('div', { class: 'j-mtable' },
                h('div', { class: 'j-mrow head' }, h('span', null, 'العضو'), h('span', null, 'دفع'), h('span', null, 'قبض'), h('span', null, 'الفرق')),
                stats.map((item) => h('div', { class: 'j-mrow' },
                    h('span', { class: 'j-mname' }, h('b', null, item.member.name), h('i', null, 'بيقبض ' + J.monthName(circle, item.order))),
                    h('span', { class: 'j-mfig' }, fmtNum(item.paidTotal)),
                    h('span', { class: 'j-mfig' }, item.collected > 0 ? fmtNum(item.collected) : '—'),
                    h('span', { class: 'j-mfig ' + (item.balance > 0 ? 'pos' : item.balance < 0 ? 'neg' : 'zero') },
                        item.balance === 0 ? 'مظبوط' : (item.balance > 0 ? 'ليه ' : 'عليه ') + fmtNum(Math.abs(item.balance)))))),
            h('div', { class: 'j-unit' }, 'كل الأرقام بالجنيه المصري'),
            h('div', { class: 'j-audit' },
                h('div', { class: 'j-kv' }, h('span', null, 'إجمالي اللي اتقبض'), h('b', null, Money(totals.collectedAll))),
                h('div', { class: 'j-kv' }, h('span', null, 'اتسلّم للقابضين (' + totals.receivedCount + ')'), h('b', null, Money(totals.receivedAll))),
                h('div', { class: 'j-kv' },
                    h('span', null, totals.held < 0 ? 'الجمعية دفعت أكتر مما اتقبض' : 'مع الجمعية دلوقتي'),
                    h('b', null, Money(Math.abs(totals.held)))),
                h('div', { class: 'j-check' }, CheckIcon(), ' التحقق: مجموع أرصدة الأعضاء ' + fmtNum(totals.balances) + ' = المحصّل ' + fmtNum(totals.collectedAll) + ' − المسلّم ' + fmtNum(totals.receivedAll)))),
        h('div', { class: 'j-footbtns' },
            h('button', { type: 'button', class: 'j-btn big', onclick: () => api.openSummary(circle.id, month) }, 'ملخص للجروب'),
            h('button', { type: 'button', class: 'j-btn ghost big', onclick: api.home }, 'كل الجمعيات')));
}

export function MonthScreen(circle, index, today, api) {
    const n = circle.members.length;
    const view = J.monthView(circle, index);
    const due = J.dueInfo(circle, index, today);

    return h('div', null,
        Head('تسجيل الدفعات', J.monthName(circle, index), () => api.setMonth(circle.id, index)),
        h('div', { class: 'j-card j-monthcard' },
            h('div', { class: 'j-monthhead' },
                h('div', null,
                    h('span', { class: 'j-lbl' }, J.monthName(circle, index)),
                    h('div', { class: 'j-monthtitle' }, (view.collector ? view.collector.name : '—') + ' بيقبض'),
                    h('span', { class: 'j-sub' }, 'الشهر ' + (index + 1) + ' من ' + n + ' · ميعاد الدفع يوم ' + due.day)),
                h('div', { class: 'j-monthnav' },
                    h('button', { type: 'button', 'aria-label': 'الشهر اللي فات', disabled: index === 0 ? true : null, onclick: () => api.moveMonth(circle.id, index, -1) }, '›'),
                    h('button', { type: 'button', 'aria-label': 'الشهر اللي جاي', disabled: index === n - 1 ? true : null, onclick: () => api.moveMonth(circle.id, index, 1) }, '‹'))),
            h('div', { class: 'j-stats3' },
                Stat('المفروض', view.expected),
                Stat('اللي اتقبض', view.collected, 'ok'),
                Stat('الناقص', view.remaining, view.remaining > 0 ? 'bad' : 'ok')),
            Bar(view.collected, view.expected),
            h('div', { class: 'j-remind ' + (view.remaining === 0 ? 'ok' : 'warn') },
                view.remaining === 0
                    ? 'الشهر كامل: ' + view.paid.length + ' من ' + n + ' دفعوا كل المبلغ.'
                    : 'دفع ' + view.paid.length + ' من ' + n + '. لسه ناقص ' + J.money(view.remaining) + '.')),
        h('div', { class: 'j-card' },
            h('div', { class: 'j-cardhead' },
                h('h3', { class: 'j-card-title' }, 'مين دفع؟'),
                h('span', { class: 'j-sub' }, 'كل واحد بيدفع ' + J.money(circle.amount))),
            h('div', { class: 'j-pays' },
                circle.members.map((member) => {
                    const paid = Boolean(circle.paid[index + ':' + member.id]);
                    return h('button', {
                        type: 'button', class: 'j-pay' + (paid ? ' on' : ''), 'aria-pressed': paid ? 'true' : 'false',
                        onclick: () => api.togglePaid(circle.id, index, member.id),
                    },
                        h('span', { class: 'j-box' }, paid ? CheckIcon() : null),
                        h('span', { class: 'j-pname' }, member.name),
                        h('span', { class: 'j-pamt' }, Money(circle.amount)),
                        h('span', { class: 'j-pstate' }, paid ? 'دفع' : 'لسه'));
                }))),
        h('div', { class: 'j-card' },
            h('div', { class: 'j-cardhead' }, h('h3', { class: 'j-card-title' }, 'استلام القابض')),
            h('button', {
                type: 'button', class: 'j-pay got' + (view.received ? ' on' : ''), 'aria-pressed': view.received ? 'true' : 'false',
                onclick: () => api.toggleGot(circle.id, index),
            },
                h('span', { class: 'j-box' }, view.received ? CheckIcon() : null),
                h('span', { class: 'j-pname' }, (view.collector ? view.collector.name : '—') + ' استلم مبلغ الشهر'),
                h('span', { class: 'j-pamt' }, Money(view.expected)),
                h('span', { class: 'j-pstate' }, view.received ? 'استلم' : 'لسه')),
            view.received && view.remaining > 0
                ? Note('warn', 'سجّلت إن القابض استلم، وفي نفس الوقت لسه ناقص ' + fmtNum(view.remaining) + ' ج.م ما دفعوهوش. رصيد الأعضاء بيتحسب على المبلغ الكامل، فخد بالك.')
                : null,
            !view.received && view.remaining === 0
                ? Note('plain', 'الشهر كامل — لو القابض خد الفلوس، علّم عليه هنا عشان أرصدة الأعضاء تتظبط.')
                : null),
        h('div', { class: 'j-footbtns' },
            h('button', { type: 'button', class: 'j-btn ghost big', onclick: () => api.setMonth(circle.id, index) }, 'رجوع للجمعية')));
}

export function MembersScreen(circle, month, api) {
    const started = J.hasStarted(circle);
    const received = J.hasReceived(circle);
    const n = circle.members.length;

    return h('div', null,
        Head('الأعضاء', 'الأسماء وترتيب القبض', () => api.setMonth(circle.id, month)),
        h('div', { class: 'j-card' },
            h('div', { class: 'j-cardhead' },
                h('h3', { class: 'j-card-title' }, 'الأسماء'),
                h('span', { class: 'j-sub' }, 'الاسم بيتحفظ لوحده')),
            h('div', { class: 'j-rows' },
                circle.members.map((member, index) => h('div', { class: 'j-ordrow' },
                    h('span', { class: 'j-ord' }, String(index + 1)),
                    h('div', { class: 'j-ordmain' },
                        h('input', {
                            type: 'text', value: member.name, maxlength: '40', fkey: 'm-name-' + member.id,
                            'aria-label': 'اسم العضو ' + (index + 1),
                            onchange: (e) => api.renameMember(circle.id, member.id, e.target.value),
                            onkeydown: (e) => { if (e.key === 'Enter') e.target.blur(); },
                        }),
                        h('span', { class: 'j-ordmonth' }, 'بيقبض ' + J.monthName(circle, index))),
                    h('div', { class: 'j-ordbtns' },
                        h('button', { type: 'button', 'aria-label': 'طلّع فوق', disabled: received || index === 0 ? true : null, onclick: () => api.moveMember(circle.id, index, -1) }, UpIcon()),
                        h('button', { type: 'button', 'aria-label': 'نزّل تحت', disabled: received || index === n - 1 ? true : null, onclick: () => api.moveMember(circle.id, index, 1) }, DownIcon()),
                        h('button', { type: 'button', class: 'del', 'aria-label': 'امسح العضو', disabled: started || n <= 2 ? true : null, onclick: () => api.removeMember(circle.id, member.id) }, TrashIcon()))))),
            h('button', { type: 'button', class: 'j-btn wide', disabled: started ? true : null, onclick: () => api.addMember(circle.id) }, PlusIcon(), ' زوّد عضو'),
            Note('plain', 'ترتيب القايمة هو ترتيب القبض: الأول بيقبض أول شهر.'),
            received
                ? Note('warn', 'الترتيب اتقفل لأن في شهر اتسلّم بالفعل. تغيير الترتيب بعد كده هيغيّر مين قبض في الشهور اللي فاتت، فسبته ثابت.')
                : started
                    ? Note('plain', 'زوّد أو امسح أعضاء بيتقفل بعد ما تبدأ تسجّل دفع، لأن عدد الأفراد هو عدد الشهور وحساب كل شهر بيتغير بيه.')
                    : null),
        h('div', { class: 'j-footbtns' },
            h('button', { type: 'button', class: 'j-btn primary big', onclick: () => api.setMonth(circle.id, month) }, 'خلصت')));
}

export function SummaryScreen(circle, index, api) {
    const view = J.monthView(circle, index);
    const n = circle.members.length;
    const text = J.summaryText(circle, index);

    return h('div', null,
        Head('ملخص للجروب', 'صورة نضيفة تبعتها في الواتساب', () => api.setMonth(circle.id, index)),
        h('div', { class: 'j-monthbar' },
            h('button', { type: 'button', 'aria-label': 'الشهر اللي فات', disabled: index === 0 ? true : null, onclick: () => api.moveSummary(circle.id, index, -1) }, '›'),
            h('span', null, J.monthName(circle, index)),
            h('button', { type: 'button', 'aria-label': 'الشهر اللي جاي', disabled: index === n - 1 ? true : null, onclick: () => api.moveSummary(circle.id, index, 1) }, '‹')),
        h('div', { class: 'j-shot' },
            h('div', { class: 'j-shot-head' },
                h('span', { class: 'j-shot-name' }, circle.name),
                h('span', { class: 'j-shot-month' }, J.monthName(circle, index) + ' · الشهر ' + (index + 1) + ' من ' + n)),
            h('div', { class: 'j-shot-stats' },
                h('div', null, h('span', null, 'المفروض'), h('b', null, Money(view.expected))),
                h('div', { class: 'good' }, h('span', null, 'اتقبض'), h('b', null, Money(view.collected))),
                h('div', { class: view.remaining > 0 ? 'bad' : 'good' }, h('span', null, 'الناقص'), h('b', null, view.remaining > 0 ? Money(view.remaining) : 'ولا حاجة'))),
            h('div', { class: 'j-shot-collector' },
                h('span', null, 'بيقبض الشهر ده'),
                h('b', null, view.collector ? view.collector.name : '—')),
            h('div', { class: 'j-shot-group' },
                h('span', { class: 'j-shot-lbl' }, 'دفعوا (' + view.paid.length + ')'),
                h('div', { class: 'j-shot-names' },
                    view.paid.length
                        ? view.paid.map((member) => h('span', { class: 'j-tag ok' }, member.name))
                        : h('span', { class: 'j-shot-none' }, 'محدش دفع لسه'))),
            h('div', { class: 'j-shot-group' },
                h('span', { class: 'j-shot-lbl' }, 'لسه مدفعوش (' + view.unpaid.length + ')'),
                h('div', { class: 'j-shot-names' },
                    view.unpaid.length
                        ? view.unpaid.map((member) => h('span', { class: 'j-tag no' }, member.name))
                        : h('span', { class: 'j-shot-none' }, 'كلهم دفعوا'))),
            h('div', { class: 'j-shot-foot' },
                h('span', null, 'ميعاد الدفع: يوم ' + circle.dueDay + ' من الشهر'),
                h('span', null, 'دفتر الجمعية'))),
        h('div', { class: 'j-copybox' },
            h('div', { class: 'j-copyrow' },
                CopyButton(text, 'انسخ الكلام'),
                h('button', { type: 'button', class: 'j-btn ghost', onclick: () => api.setMonth(circle.id, index) }, 'رجوع')),
            h('p', { class: 'j-help' }, 'خد سكرين شوت للكارت اللي فوق وابعته في جروب الواتساب، أو انسخ الكلام وابعته رسالة.')));
}

export function BackupScreen(store, backupState, api) {
    const backup = JSON.stringify(store);
    const confirm = backupState.confirm;
    return h('div', null,
        Head('نسخة احتياطية', 'احفظ بياناتك أو رجّعها', api.home),
        h('div', { class: 'j-card' },
            h('h3', { class: 'j-card-title' }, 'نسخة احتياطية'),
            h('p', { class: 'j-help' }, 'البيانات بتتحفظ على تليفونك لوحده. لو مسحت بيانات المتصفح أو غيّرت الموبايل، النص ده هو اللي بيرجّع كل حاجة.'),
            h('textarea', { class: 'j-textarea', readonly: true, 'aria-label': 'نسخة احتياطية', value: backup }),
            h('div', { class: 'j-copyrow' }, CopyButton(backup, 'انسخ النسخة'))),
        h('div', { class: 'j-card' },
            h('h3', { class: 'j-card-title' }, 'استرجاع نسخة'),
            h('p', { class: 'j-help' }, 'الصق النص اللي نسخته قبل كده، واضغط استرجاع. ده بيستبدل كل البيانات اللي على التليفون.'),
            h('textarea', {
                class: 'j-textarea', fkey: 'restore-text', placeholder: '{"v":1,"circles":[...]}', 'aria-label': 'نص النسخة',
                oninput: (e) => api.setBackup({ draft: e.target.value, confirm: false }),
            }, backupState.draft),
            h('div', { class: 'j-copyrow' },
                h('button', {
                    type: 'button', class: 'j-btn' + (confirm ? ' danger' : ''), disabled: !backupState.draft.trim() ? true : null,
                    onclick: () => api.restore(),
                }, confirm ? 'متأكد؟ اضغط تاني' : 'استرجع النسخة'),
                h('button', { type: 'button', class: 'j-btn ghost', onclick: api.home }, 'رجوع')),
            backupState.message
                ? Note(backupState.message.indexOf('تمام') === 0 ? 'ok' : 'warn', backupState.message)
                : null));
}
