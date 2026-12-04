<script setup lang="ts">
/**
 * The terms of the deposit. In the goal mode one of the amount, the rate and the term is found, not typed: that field is
 * read-only and says so.
 * Условия вклада. В режиме цели одно из полей (сумма, ставка, срок) подбирается, а не вводится: оно только для чтения.
 */
import { computed } from 'vue';
import {
    TaoButton,
    TaoCard,
    TaoCombobox,
    TaoDate,
    TaoDragNumber,
    TaoFormField,
    TaoInputNumber,
    TaoSegmented,
    TaoSegmentedOption,
    TaoSelect,
    TaoSpoiler,
    TaoSwitch,
    TaoTag,
} from '@1337exp/taoui';
import { plural, useI18n } from '@/i18n';
import { amount as amountText, day, decimal, percent, regionName } from '@/app/format';
import { result, solved, taxYear } from '@/app/calc';
import { newFlowId } from '@/app/persist';
import { browserLanguages, goal, input, type Solve } from '@/app/state';
import { presetById, ruKeyRate, ruKeyYear, sortPresets } from '@/core/tax';
import { CAPITALIZATIONS, type TermUnit } from '@/core/types';

const { t } = useI18n();

const capItems = computed(() => CAPITALIZATIONS.map((id) => ({ id, label: t(`form.cap.${id}`) })));
const UNITS: TermUnit[] = ['day', 'month', 'year'];

const isGoal = computed(() => goal.mode === 'goal');
const solving = (what: Solve): boolean => isGoal.value && goal.solve === what;

/** A found value shows in its field; an unreachable goal leaves the field empty. / Подобранное видно в своём поле. */
const found = (what: Solve): number | null => (solved.value && goal.solve === what ? solved.value.value : null);

// the rate is a fraction in the state and a percent on the screen / ставка долей в состоянии и процентом на экране
const ratePercent = computed<number | null>({
    get: () => {
        const rate = solving('rate') ? found('rate') : input.rate;
        return rate === null ? null : Math.round(rate * 1e6) / 1e4;
    },
    set: (value) => {
        input.rate = value === null ? Number.NaN : value / 100;
    },
});
const amount = computed<number | null>({
    get: () => (solving('amount') ? found('amount') : Number.isNaN(input.amount) ? null : input.amount),
    set: (value) => {
        input.amount = value ?? Number.NaN;
    },
});
const term = computed<number | null>({
    get: () => (solving('term') ? found('term') : input.term || null),
    set: (value) => {
        input.term = value ?? 0;
    },
});

const closes = computed(() => (result.value ? t('form.closes', [day(result.value.closes), plural('day', result.value.days)]) : undefined));

const regularOn = computed({
    get: () => input.regular !== null,
    set: (on: boolean) => {
        input.regular = on ? { amount: 10_000, every: 'month' } : null;
    },
});
const everyItems = computed(() => [
    { id: 'month', label: t('flows.every.month') },
    { id: 'quarter', label: t('flows.every.quarter') },
]);

function addFlow(): void {
    // a month after the opening, or after the last operation: a new row rarely means the same day
    // через месяц после открытия или последней операции: новая строка редко про тот же день
    const last = input.flows.at(-1)?.date ?? input.opened;
    const [y, m, d] = last.split('-').map(Number) as [number, number, number];
    const next = new Date(Date.UTC(y, m, Math.min(d, new Date(Date.UTC(y, m + 1, 0)).getUTCDate())));
    input.flows.push({ id: newFlowId(), date: next.toISOString().slice(0, 10), amount: 50_000 });
}
function removeFlow(id: string): void {
    input.flows = input.flows.filter((flow) => flow.id !== id);
}
const flowsTitle = computed(() => {
    const count = input.flows.length + (input.regular ? 1 : 0);
    return count ? `${t('flows.title')} · ${count}` : t('flows.title');
});
const taxTitle = computed(() => (input.tax.on ? `${t('tax.title')} · ${percent(input.tax.rate)}` : t('tax.title')));

// countries likely for this browser first / вероятные для этого браузера страны первыми
const presetItems = computed(() => sortPresets(browserLanguages()).map((preset) => ({ id: preset.id, label: regionName(preset.country) })));
const presetModel = computed<string | null>({
    get: () => input.tax.preset || null,
    set: (id) => {
        input.tax.preset = id ?? '';
    },
});
const preset = computed(() => presetById(input.tax.preset));
const presetNote = computed(() => {
    const p = preset.value;
    if (!p) return '';
    if (p.id !== 'ru') return t(`tax.note.${p.id}` as 'tax.note.kz');
    const year = taxYear.value;
    const keyYear = ruKeyYear(year);
    const key = ruKeyRate(keyYear);
    const note = t(year === keyYear ? 'tax.note.ru' : 'tax.note.ruLater', [String(year), amountText(p.free(year).free)]);
    return key.guessed ? `${note} ${t('tax.note.ruGuess', [String(keyYear), percent(key.rate)])}` : note;
});
// a number typed by hand makes the tax one's own / число, набранное руками, делает налог своим
const taxRate = computed<number | null>({
    get: () => Math.round(input.tax.rate * 1e6) / 1e4,
    set: (value) => {
        input.tax.preset = '';
        input.tax.rate = (value ?? 0) / 100;
    },
});
const taxFree = computed<number | null>({
    get: () => input.tax.free,
    set: (value) => {
        input.tax.preset = '';
        input.tax.free = value ?? 0;
    },
});
const skipped = computed(() => result.value?.skipped ?? 0);
</script>

<template>
    <TaoCard class="form" surface="glass" :aria-label="t('form.label')">
        <div class="form__body">
            <TaoSegmented v-model="goal.mode" :legend="t('mode.label')" block>
                <TaoSegmentedOption value="income">{{ t('mode.income') }}</TaoSegmentedOption>
                <TaoSegmentedOption value="goal">{{ t('mode.goal') }}</TaoSegmentedOption>
            </TaoSegmented>

            <div v-if="isGoal" class="form__goal">
                <TaoFormField :label="t('goal.target')">
                    <TaoInputNumber v-model="goal.target" :min="0" :step="10_000" :precision="2" :controls="false" :format="amountText" />
                </TaoFormField>
                <TaoFormField :label="t('goal.solve')">
                    <TaoSegmented v-model="goal.solve" :aria-label="t('goal.solve')" block>
                        <TaoSegmentedOption value="amount">{{ t('goal.solveWhat.amount') }}</TaoSegmentedOption>
                        <TaoSegmentedOption value="rate">{{ t('goal.solveWhat.rate') }}</TaoSegmentedOption>
                        <TaoSegmentedOption value="term">{{ t('goal.solveWhat.term') }}</TaoSegmentedOption>
                    </TaoSegmented>
                </TaoFormField>
            </div>

            <div class="form__pair">
                <TaoFormField :label="t('form.amount')">
                    <TaoInputNumber v-model="amount" :min="0" :step="10_000" :precision="2" :controls="false" :format="amountText" :read-only="solving('amount')" />
                    <template v-if="solving('amount')" #label-end><TaoTag tone="info" flat size="small">{{ t('goal.solved') }}</TaoTag></template>
                </TaoFormField>
                <TaoFormField :label="t('form.rate')">
                    <TaoDragNumber :model-value="ratePercent ?? 0" :min="0" :max="9999" :step="0.1" :precision="4" :format="decimal" :read-only="solving('rate')" @update:model-value="ratePercent = $event" />
                    <template v-if="solving('rate')" #label-end><TaoTag tone="info" flat size="small">{{ t('goal.solved') }}</TaoTag></template>
                </TaoFormField>
            </div>

            <TaoFormField :label="t('form.term')" :hint="closes">
                <div class="form__term">
                    <TaoSegmented v-model="input.termUnit" :aria-label="t('form.termUnit')" :disabled="solving('term')" block>
                        <TaoSegmentedOption v-for="unit in UNITS" :key="unit" :value="unit">{{ t(`form.unit.${unit}`) }}</TaoSegmentedOption>
                    </TaoSegmented>
                    <TaoDragNumber :model-value="term ?? 0" :min="1" :read-only="solving('term')" @update:model-value="term = $event" />
                </div>
                <template v-if="solving('term')" #label-end><TaoTag tone="info" flat size="small">{{ t('goal.solved') }}</TaoTag></template>
            </TaoFormField>

            <div class="form__pair">
                <TaoFormField :label="t('form.opened')">
                    <TaoDate v-model="input.opened" editable />
                </TaoFormField>
                <TaoFormField :label="t('form.capitalization')">
                    <TaoSelect v-model="input.capitalization" :items="capItems" :clearable="false" />
                </TaoFormField>
            </div>

            <div class="form__more">
                <TaoSpoiler :title="flowsTitle">
                    <div class="form__spoiler">
                        <TaoSwitch v-model="regularOn" :label="t('flows.regular')" />
                        <div v-if="input.regular" class="form__pair">
                            <TaoFormField :label="t('flows.regularAmount')">
                                <TaoInputNumber v-model="input.regular.amount" :min="0" :step="1000" :precision="2" :controls="false" :format="amountText" />
                            </TaoFormField>
                            <TaoFormField :label="t('flows.everyLabel')">
                                <TaoSelect v-model="input.regular.every" :items="everyItems" :clearable="false" />
                            </TaoFormField>
                        </div>

                        <div class="form__once">
                            <span class="form__caption">{{ t('flows.once') }}</span>
                            <p v-if="!input.flows.length" class="form__empty">{{ t('flows.none') }}</p>
                            <div v-for="flow in input.flows" :key="flow.id" class="form__flow">
                                <TaoDate v-model="flow.date" editable :aria-label="t('flows.date')" />
                                <TaoInputNumber v-model="flow.amount" :step="1000" :precision="2" :controls="false" :format="amountText" :aria-label="t('flows.sum')" />
                                <TaoButton variant="ghost" tone="neutral" icon="tao-trash" :aria-label="t('flows.remove')" @click="removeFlow(flow.id)" />
                            </div>
                            <p v-if="input.flows.length" class="form__note">{{ t('flows.signHint') }}</p>
                            <p v-if="skipped" class="form__note form__note--warn">{{ t('flows.skipped', [String(skipped)]) }}</p>
                            <TaoButton variant="ghost" tone="neutral" icon="tao-plus" class="form__add" @click="addFlow">{{ t('flows.add') }}</TaoButton>
                        </div>
                    </div>
                </TaoSpoiler>

                <TaoSpoiler :title="taxTitle">
                    <div class="form__spoiler">
                        <TaoSwitch v-model="input.tax.on" :label="t('tax.on')" />
                        <template v-if="input.tax.on">
                            <TaoFormField :label="t('tax.preset')" :hint="presetNote || undefined">
                                <TaoCombobox v-model="presetModel" :items="presetItems" :placeholder="t('tax.own')" :clearable="false" />
                            </TaoFormField>
                            <div class="form__pair">
                                <TaoFormField :label="t('tax.rate')">
                                    <TaoInputNumber v-model="taxRate" :min="0" :max="100" :step="1" :precision="4" :controls="false" :format="decimal" />
                                </TaoFormField>
                                <TaoFormField :label="t('tax.free')">
                                    <TaoInputNumber v-model="taxFree" :min="0" :step="1000" :precision="2" :controls="false" :format="amountText" />
                                </TaoFormField>
                            </div>
                            <TaoFormField :label="t('tax.other')" :hint="t('tax.otherHint')">
                                <TaoInputNumber v-model="input.tax.otherIncome" :min="0" :step="1000" :precision="2" :controls="false" :format="amountText" />
                            </TaoFormField>
                            <p class="form__note">{{ t('tax.how') }}</p>
                        </template>
                    </div>
                </TaoSpoiler>
            </div>
        </div>
    </TaoCard>
</template>

<style scoped>
.form__body {
    display: grid;
    gap: var(--tao-space-5);
}

.form__goal {
    display: grid;
    gap: var(--tao-space-5);
    padding: var(--tao-space-4);
    border-radius: var(--tao-radius-md);
    background: var(--tao-color-surface-sunken, var(--tao-color-bg));
}

.form__term {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: var(--tao-space-4);
}

/* three units in half of the width: less air inside, no wrapping / три единицы в половине ширины: меньше воздуха внутри, без переноса */
.form__term :deep(.tao-segmented-option__face) {
    padding-inline: var(--tao-space-1);
    white-space: nowrap;
}

/* the «solved» tag is taller than the label: its height must not push the field down, it hangs over the line instead / тег «Подобрано» выше подписи: его высота не должна сдвигать поле, он выступает за строку */
:deep(.tao-form-field__head > .tao-tag) {
    margin-block: -8px;
}

/* the drag number would keep its own minimal width and run out of a narrow column / поле с протяжкой держит свою минимальную ширину и вылезает из узкой колонки */
:deep(.tao-drag-number) {
    min-width: 0;
}

.form__pair {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: var(--tao-space-4);
}

.form__more {
    display: grid;
    gap: var(--tao-space-2);
}

.form__spoiler {
    display: grid;
    gap: var(--tao-space-4);
}

.form__once {
    display: grid;
    gap: var(--tao-space-2);
}

.form__caption {
    color: var(--tao-color-text);
    font-weight: 500;
}

.form__empty,
.form__note {
    margin: 0;
    color: var(--tao-color-text-muted);
    font-size: 13px;
}

.form__note--warn {
    color: var(--tao-color-warning);
}

.form__flow {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) auto;
    gap: var(--tao-space-2);
}

.form__add {
    justify-self: start;
}
</style>
