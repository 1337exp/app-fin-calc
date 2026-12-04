<script setup lang="ts">
/**
 * The answer: the sum at the end (or, in the goal mode, what was found), what it is made of, and two quiet actions.
 * Ответ: сумма в конце срока (или, в режиме цели, что подобрано), из чего она сложилась, и два тихих действия.
 */
import { computed } from 'vue';
import { TaoButton, TaoCard, TaoDivider, TaoSparkline, toast } from '@1337exp/taoui';
import { plural, useI18n } from '@/i18n';
import { money, percent } from '@/app/format';
import { MOCK_RESULT, MOCK_SOLVED } from '@/app/mock';
import { goal, input, reset } from '@/app/state';
import ShareBar from './ShareBar.vue';

const { t } = useI18n();
const result = MOCK_RESULT;

const isGoal = computed(() => goal.mode === 'goal');
const heroLabel = computed(() => {
    if (!isGoal.value) return t('result.final');
    return t(goal.solve === 'amount' ? 'result.needAmount' : goal.solve === 'rate' ? 'result.needRate' : 'result.needTerm');
});
const heroValue = computed(() => {
    if (!isGoal.value) return money(result.final);
    if (goal.solve === 'amount') return money(MOCK_SOLVED.amount);
    if (goal.solve === 'rate') return percent(MOCK_SOLVED.rate);
    return `${MOCK_SOLVED.term} ${t(`form.unit.${input.termUnit}`)}`;
});

const parts = computed(() => {
    const list = [
        { id: 'invested', label: t('result.invested'), value: result.invested, color: 'color-mix(in oklab, var(--tao-color-text) 40%, transparent)' },
        { id: 'interest', label: t('result.interest'), value: result.interest, color: 'var(--tao-color-success)' },
    ];
    if (input.tax.on) list.push({ id: 'tax', label: t('result.tax'), value: -result.tax, color: 'var(--tao-color-danger)' });
    return list;
});
const extra = computed(() => result.interest - result.simpleInterest);
const balances = computed(() => [result.invested, ...result.rows.map((row) => row.balance)]);

async function copyLink(): Promise<void> {
    try {
        await navigator.clipboard.writeText(location.href);
        toast.success(t('result.copied'));
    } catch {
        // the clipboard is refused (no focus, no permission): nothing to say but the link itself / буфер недоступен
        toast.info(location.href);
    }
}
</script>

<template>
    <TaoCard class="result" :aria-label="t('result.title')">
        <div class="result__body">
            <div class="result__hero" aria-live="polite">
                <span class="result__label">{{ heroLabel }}</span>
                <strong class="result__value num">{{ heroValue }}</strong>
                <span class="result__sub">
                    <span class="num">{{ t('result.income', [money(result.interest - result.tax)]) }}</span>
                    <span aria-hidden="true">·</span>
                    <span class="num">{{ t('result.effective', [percent(result.effectiveRate)]) }}</span>
                </span>
            </div>

            <ShareBar :parts="parts.filter((part) => part.value > 0)" :label="t('result.share')" />

            <dl class="result__parts">
                <div v-for="part in parts" :key="part.id" class="result__part">
                    <dt><span class="result__dot" :style="{ background: part.color }" aria-hidden="true" />{{ part.label }}</dt>
                    <dd class="num">{{ money(part.value) }}</dd>
                </div>
                <template v-if="input.tax.on">
                    <TaoDivider />
                    <div class="result__part result__part--strong">
                        <dt>{{ t('result.net') }}</dt>
                        <dd class="num">{{ money(result.interest - result.tax) }}</dd>
                    </div>
                </template>
            </dl>

            <p v-if="extra > 0" class="result__note">{{ t('result.extra', [money(extra)]) }}</p>

            <div class="result__growth">
                <span class="result__caption">{{ t('result.growth') }} · {{ plural('period', result.rows.length) }}</span>
                <TaoSparkline :values="balances" :label="t('result.growth')" tone="success" area dot :height="48" />
            </div>

            <div class="result__actions">
                <TaoButton variant="ghost" tone="neutral" icon="link" @click="copyLink">{{ t('result.copyLink') }}</TaoButton>
                <TaoButton variant="ghost" tone="neutral" icon="reset" @click="reset">{{ t('result.reset') }}</TaoButton>
            </div>
        </div>
    </TaoCard>
</template>

<style scoped>
.result__body {
    display: grid;
    gap: var(--tao-space-5);
}

.result__hero {
    display: grid;
    gap: var(--tao-space-1);
}

.result__label,
.result__caption {
    color: var(--tao-color-text-muted);
}

.result__caption {
    font-size: 13px;
}

.result__value {
    color: var(--tao-color-text-strong);
    font-size: clamp(32px, 6vw, 44px);
    font-weight: 600;
    line-height: 1.1;
    letter-spacing: -0.01em;
}

.result__sub {
    display: flex;
    flex-wrap: wrap;
    gap: var(--tao-space-2);
    color: var(--tao-color-text);
}

.result__parts {
    display: grid;
    gap: var(--tao-space-3);
    margin: 0;
}

.result__part {
    display: flex;
    gap: var(--tao-space-4);
    justify-content: space-between;
}

.result__part dt {
    display: inline-flex;
    gap: var(--tao-space-2);
    align-items: center;
    color: var(--tao-color-text);
}

.result__part dd {
    margin: 0;
    color: var(--tao-color-text-strong);
    font-weight: 500;
}

.result__part--strong dt {
    color: var(--tao-color-text-strong);
}

.result__dot {
    width: 10px;
    height: 10px;
    border-radius: 3px;
}

.result__note {
    margin: 0;
    color: var(--tao-color-text-muted);
    font-size: 13px;
}

.result__growth {
    display: grid;
    gap: var(--tao-space-2);
}

.result__actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--tao-space-2);
    margin: 0 calc(-1 * var(--tao-space-3)) calc(-1 * var(--tao-space-2));
}
</style>
