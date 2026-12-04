<script setup lang="ts">
/**
 * The calendar of the deposit: one row a capitalization (or a month, when the interest is daily or at the end), the total
 * under it, and a copy as tab-separated text that a spreadsheet pastes as a table.
 * График вклада: строка на капитализацию (или месяц, если проценты каждый день или в конце), итог под ним и копия текстом
 * через табуляцию, которую таблица вставит столбцами.
 */
import { computed, onBeforeUnmount, ref } from 'vue';
import { TaoButton, TaoCard, TaoTable, toast, type TaoTableColumn } from '@1337exp/taoui';
import { plural, useI18n } from '@/i18n';
import { day, dayShort, money, signed } from '@/app/format';
import { result as counted } from '@/app/calc';
import type { ScheduleRow } from '@/core/types';

const { t } = useI18n();
/** The card is shown only with a result (see App.vue). / Карточка видна только с результатом. */
const result = computed(() => counted.value!);

type Row = ScheduleRow & { id: number };
const rows = computed<Row[]>(() => result.value.rows.map((row, index) => ({ ...row, id: index + 1 })));
/** A long calendar shows its first year; the rest opens on a button, not in a scroll inside the page. / Длинный график показывает первый год. */
const FIRST = 12;
const all = ref(false);
const shown = computed(() => (all.value ? rows.value : rows.value.slice(0, FIRST)));
const hasFlows = computed(() => result.value.rows.some((row) => row.flow !== 0));

// a phone keeps three columns in a row instead of turning every row into a tall card
// на телефоне три столбца в строку, а не высокая карточка на каждую строку
const narrowQuery = window.matchMedia('(max-width: 600px)');
const narrow = ref(narrowQuery.matches);
const onNarrow = (event: MediaQueryListEvent): void => {
    narrow.value = event.matches;
};
narrowQuery.addEventListener('change', onNarrow);
onBeforeUnmount(() => narrowQuery.removeEventListener('change', onNarrow));

const columns = computed<TaoTableColumn<Row>[]>(() => [
    ...(narrow.value ? [] : [{ id: 'id', label: t('schedule.n'), width: 56 }]),
    { id: 'date', label: t('schedule.date'), nowrap: true },
    ...(narrow.value ? [] : [{ id: 'days', label: t('schedule.days'), align: 'right' as const }]),
    ...(hasFlows.value ? [{ id: 'flow', label: t('schedule.flow'), align: 'right' as const }] : []),
    { id: 'interest', label: t('schedule.interest'), align: 'right' },
    { id: 'balance', label: t('schedule.balance'), align: 'right' },
]);

const lead = computed(() => t('schedule.lead', [plural('period', result.value.rows.length), day(result.value.opened), day(result.value.closes)]));

async function copyTable(): Promise<void> {
    const head = columns.value.map((column) => column.label);
    const body = rows.value.map((row) =>
        columns.value.map((column) => {
            if (column.id === 'date') return dayShort(row.date);
            const value = row[column.id as keyof Row];
            return typeof value === 'number' && column.id !== 'id' && column.id !== 'days' ? money(value) : String(value);
        }),
    );
    const text = [head, ...body].map((cells) => cells.join('\t')).join('\n');
    try {
        await navigator.clipboard.writeText(text);
        toast.success(t('schedule.copied'));
    } catch {
        toast.danger(t('schedule.copy'));
    }
}
</script>

<template>
    <TaoCard class="schedule" surface="glass" :padding="narrow ? 12 : undefined" :aria-label="t('schedule.title')">
        <div class="schedule__body">
            <header class="schedule__head">
                <div>
                    <h2 class="schedule__title">{{ t('schedule.title') }}</h2>
                    <p class="schedule__lead">{{ lead }}</p>
                </div>
                <TaoButton variant="ghost" tone="neutral" icon="table" @click="copyTable">{{ t('schedule.copy') }}</TaoButton>
            </header>

            <TaoTable :columns="columns" :rows="shown">
                <template #cell-date="{ row }"><span class="num">{{ dayShort(row.date) }}</span></template>
                <template #cell-days="{ row }"><span class="num">{{ row.days }}</span></template>
                <template #cell-flow="{ row }"><span class="num">{{ signed(row.flow) }}</span></template>
                <template #cell-interest="{ row }"><span class="num schedule__interest">+{{ money(row.interest) }}</span></template>
                <template #cell-balance="{ row }"><span class="num schedule__balance">{{ money(row.balance) }}</span></template>
            </TaoTable>

            <TaoButton v-if="rows.length > FIRST" variant="ghost" tone="neutral" :icon-end="all ? 'tao-chevron-up' : 'tao-chevron-down'" class="schedule__more" @click="all = !all">
                {{ all ? t('schedule.less') : t('schedule.more', [String(rows.length)]) }}
            </TaoButton>

            <div class="schedule__total">
                <span>{{ t('schedule.total') }}</span>
                <span class="num">{{ plural('day', result.days) }}</span>
                <span class="num schedule__interest">+{{ money(result.interest) }}</span>
                <strong class="num">{{ money(result.final) }}</strong>
            </div>

            <p class="schedule__note">{{ t('schedule.note') }}</p>
        </div>
    </TaoCard>
</template>

<style scoped>
.schedule__body {
    display: grid;
    gap: var(--tao-space-4);
}

.schedule__head {
    display: flex;
    flex-wrap: wrap;
    gap: var(--tao-space-3);
    align-items: flex-start;
    justify-content: space-between;
}

.schedule__title {
    margin: 0;
    color: var(--tao-color-text-strong);
    font-size: var(--tao-heading-5);
}

.schedule__lead,
.schedule__note {
    margin: var(--tao-space-1) 0 0;
    color: var(--tao-color-text-muted);
    font-size: 13px;
}

.schedule__interest {
    color: var(--tao-color-success);
}

.schedule__balance {
    color: var(--tao-color-text-strong);
}

.schedule__more {
    justify-self: start;
}

.schedule__total {
    display: grid;
    grid-template-columns: 1fr auto auto auto;
    gap: var(--tao-space-5);
    padding: 0 var(--tao-space-4);
    color: var(--tao-color-text);
}

.schedule__total strong {
    color: var(--tao-color-text-strong);
}

@media (max-width: 600px) {
    .schedule__total {
        grid-template-columns: 1fr auto;
        gap: var(--tao-space-2) var(--tao-space-4);
    }
}
</style>
