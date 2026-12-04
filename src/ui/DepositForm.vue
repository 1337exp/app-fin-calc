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
    TaoDate,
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
import { day, percent, whole } from '@/app/format';
import { MOCK_RESULT, MOCK_SOLVED } from '@/app/mock';
import { goal, input, type Solve } from '@/app/state';
import type { Capitalization, TermUnit } from '@/core/types';

const { t } = useI18n();

const CAPS: Capitalization[] = ['none', 'day', 'month', 'month2', 'quarter', 'month4', 'half', 'year'];
const capItems = computed(() => CAPS.map((id) => ({ id, label: t(`form.cap.${id}`) })));
const UNITS: TermUnit[] = ['day', 'month', 'year'];

const isGoal = computed(() => goal.mode === 'goal');
const solving = (what: Solve): boolean => isGoal.value && goal.solve === what;

// the rate is a fraction in the state and a percent on the screen / ставка долей в состоянии и процентом на экране
const ratePercent = computed<number | null>({
    get: () => (solving('rate') ? Math.round(MOCK_SOLVED.rate * 1e4) / 100 : Math.round(input.rate * 1e6) / 1e4),
    set: (value) => {
        input.rate = (value ?? 0) / 100;
    },
});
const amount = computed<number | null>({
    get: () => (solving('amount') ? MOCK_SOLVED.amount : input.amount),
    set: (value) => {
        input.amount = value ?? 0;
    },
});
const term = computed<number | null>({
    get: () => (solving('term') ? MOCK_SOLVED.term : input.term),
    set: (value) => {
        input.term = value ?? 1;
    },
});

const closes = computed(() => t('form.closes', [day(MOCK_RESULT.closes), plural('day', MOCK_RESULT.days)]));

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

let nextId = 1;
function addFlow(): void {
    input.flows.push({ id: `f${nextId++}`, date: input.opened, amount: 50_000 });
}
function removeFlow(id: string): void {
    input.flows = input.flows.filter((flow) => flow.id !== id);
}
const flowsTitle = computed(() => {
    const count = input.flows.length + (input.regular ? 1 : 0);
    return count ? `${t('flows.title')} · ${count}` : t('flows.title');
});
const taxTitle = computed(() => (input.tax.on ? `${t('tax.title')} · ${t('tax.on')}` : t('tax.title')));
const taxYear = MOCK_RESULT.taxYears[0]!;
</script>

<template>
    <TaoCard class="form" :aria-label="t('form.label')">
        <div class="form__body">
            <TaoSegmented v-model="goal.mode" :legend="t('mode.label')" block>
                <TaoSegmentedOption value="income">{{ t('mode.income') }}</TaoSegmentedOption>
                <TaoSegmentedOption value="goal">{{ t('mode.goal') }}</TaoSegmentedOption>
            </TaoSegmented>

            <div v-if="isGoal" class="form__goal">
                <TaoFormField :label="t('goal.target')">
                    <TaoInputNumber v-model="goal.target" :min="0" :step="10_000" :controls="false" />
                </TaoFormField>
                <TaoFormField :label="t('goal.solve')">
                    <TaoSegmented v-model="goal.solve" :aria-label="t('goal.solve')" block>
                        <TaoSegmentedOption value="amount">{{ t('goal.solveWhat.amount') }}</TaoSegmentedOption>
                        <TaoSegmentedOption value="rate">{{ t('goal.solveWhat.rate') }}</TaoSegmentedOption>
                        <TaoSegmentedOption value="term">{{ t('goal.solveWhat.term') }}</TaoSegmentedOption>
                    </TaoSegmented>
                </TaoFormField>
            </div>

            <TaoFormField :label="t('form.amount')">
                <TaoInputNumber v-model="amount" :min="0" :step="10_000" :precision="2" :controls="false" :read-only="solving('amount')" />
                <template v-if="solving('amount')" #label-end><TaoTag tone="info" flat size="small">{{ t('goal.solved') }}</TaoTag></template>
            </TaoFormField>

            <TaoFormField :label="t('form.term')" :hint="closes">
                <div class="form__term">
                    <TaoInputNumber v-model="term" :min="1" :read-only="solving('term')" />
                    <TaoSegmented v-model="input.termUnit" :aria-label="t('form.termUnit')" :disabled="solving('term')">
                        <TaoSegmentedOption v-for="unit in UNITS" :key="unit" :value="unit">{{ t(`form.unit.${unit}`) }}</TaoSegmentedOption>
                    </TaoSegmented>
                </div>
                <template v-if="solving('term')" #label-end><TaoTag tone="info" flat size="small">{{ t('goal.solved') }}</TaoTag></template>
            </TaoFormField>

            <div class="form__pair">
                <TaoFormField :label="t('form.rate')">
                    <TaoInputNumber v-model="ratePercent" :min="0" :max="999" :step="0.1" :precision="3" :read-only="solving('rate')" />
                    <template v-if="solving('rate')" #label-end><TaoTag tone="info" flat size="small">{{ t('goal.solved') }}</TaoTag></template>
                </TaoFormField>
                <TaoFormField :label="t('form.opened')">
                    <TaoDate v-model="input.opened" editable />
                </TaoFormField>
            </div>

            <TaoFormField :label="t('form.capitalization')" :hint="input.capitalization === 'none' ? undefined : t('form.capHint')">
                <TaoSelect v-model="input.capitalization" :items="capItems" :clearable="false" />
            </TaoFormField>

            <div class="form__more">
                <TaoSpoiler :title="flowsTitle">
                    <div class="form__spoiler">
                        <TaoSwitch v-model="regularOn" :label="t('flows.regular')" />
                        <div v-if="input.regular" class="form__pair">
                            <TaoFormField :label="t('flows.regularAmount')">
                                <TaoInputNumber v-model="input.regular.amount" :min="0" :step="1000" :controls="false" />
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
                                <TaoInputNumber v-model="flow.amount" :step="1000" :controls="false" :aria-label="t('flows.sum')" />
                                <TaoButton variant="ghost" tone="neutral" icon="tao-trash" :aria-label="t('flows.remove')" @click="removeFlow(flow.id)" />
                            </div>
                            <p v-if="input.flows.length" class="form__note">{{ t('flows.signHint') }}</p>
                            <TaoButton variant="ghost" tone="neutral" icon="tao-plus" class="form__add" @click="addFlow">{{ t('flows.add') }}</TaoButton>
                        </div>
                    </div>
                </TaoSpoiler>

                <TaoSpoiler :title="taxTitle">
                    <div class="form__spoiler">
                        <TaoSwitch v-model="input.tax.on" :label="t('tax.on')" />
                        <p class="form__note">
                            {{ t('tax.hint', [String(taxYear.year), whole(taxYear.free)]) }}
                            <template v-if="taxYear.guessed"><br />{{ t('tax.guess', [String(taxYear.year), percent(0.16)]) }}</template>
                        </p>
                        <TaoFormField v-if="input.tax.on" :label="t('tax.other')" :hint="t('tax.otherHint')">
                            <TaoInputNumber v-model="input.tax.otherIncome" :min="0" :step="1000" :controls="false" />
                        </TaoFormField>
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
    grid-template-columns: minmax(0, 1fr) auto;
    gap: var(--tao-space-2);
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

.form__flow {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) auto;
    gap: var(--tao-space-2);
}

.form__add {
    justify-self: start;
}

@media (max-width: 520px) {
    .form__pair {
        grid-template-columns: minmax(0, 1fr);
    }
}
</style>
