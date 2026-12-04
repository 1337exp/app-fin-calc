<script setup lang="ts">
/**
 * The answer: the sum at the end (or, in the goal mode, what was found), what it is made of, and two quiet actions.
 * Ответ: сумма в конце срока (или, в режиме цели, что подобрано), из чего она сложилась, и два тихих действия.
 */
import { computed } from 'vue';
import { TaoButton, TaoCard, TaoDivider, TaoSparkline, confirm, toast } from '@1337exp/taoui';
import { plural, useI18n } from '@/i18n';
import { money, percent } from '@/app/format';
import { counted, result, solved, trouble } from '@/app/calc';
import { linkOf } from '@/app/persist';
import { goal, input, reset } from '@/app/state';
import type { DepositResult } from '@/core/types';
import ShareBar from './ShareBar.vue';

const { t } = useI18n();

const isGoal = computed(() => goal.mode === 'goal');
const heroLabel = computed(() => {
    if (!isGoal.value) return t('result.final');
    return t(goal.solve === 'amount' ? 'result.needAmount' : goal.solve === 'rate' ? 'result.needRate' : 'result.needTerm');
});
const heroValue = computed(() => {
    const r = result.value;
    if (!r) return '';
    if (!isGoal.value || !solved.value) return money(r.final);
    if (goal.solve === 'amount') return money(solved.value.value);
    if (goal.solve === 'rate') return percent(solved.value.value);
    const unit = counted.value?.termUnit ?? input.termUnit;
    return `${solved.value.value} ${t(`form.unit.${unit}`)}`;
});

const taxed = computed(() => !!counted.value?.tax.on);
/** What the person keeps of the interest. / Что остаётся от процентов. */
const income = (r: DepositResult): number => r.interest - (taxed.value ? r.tax : 0);

const parts = computed(() => {
    const r = result.value!;
    const list = [
        { id: 'invested', label: t('result.invested'), value: r.invested, color: 'color-mix(in oklab, var(--tao-color-text) 40%, transparent)' },
        { id: 'interest', label: t('result.interest'), value: r.interest, color: 'var(--tao-color-success)' },
    ];
    if (taxed.value) list.push({ id: 'tax', label: t('result.tax'), value: -r.tax, color: 'var(--tao-color-danger)' });
    return list;
});
const extra = computed(() => (result.value ? Math.round((result.value.interest - result.value.simpleInterest) * 100) / 100 : 0));
const balances = computed(() => (result.value ? [counted.value?.amount ?? 0, ...result.value.rows.map((row) => row.balance)] : []));
/** The gain on the money put in, after the tax when it is on. / Прирост к вложенному, после налога, если он учтён. */
const gain = computed(() => (result.value ? income(result.value) / result.value.contributed : 0));

async function copyLink(): Promise<void> {
    const link = linkOf(`${location.origin}${location.pathname}`, input, goal);
    try {
        await navigator.clipboard.writeText(link);
        toast.success(t('result.copied'));
    } catch {
        // the clipboard is refused (no focus, no permission): nothing to say but the link itself / буфер недоступен
        toast.info(link);
    }
}

async function askReset(): Promise<void> {
    const yes = await confirm({ title: t('result.resetAsk'), message: t('result.resetText'), ok: t('result.reset'), tone: 'danger' });
    if (yes) reset();
}
</script>

<template>
    <TaoCard class="result" surface="glass" :aria-label="t('result.title')">
        <div v-if="!result" class="result__body">
            <p class="result__trouble" aria-live="polite">{{ t(`result.trouble.${trouble ?? 'nothing'}`) }}</p>
            <div class="result__actions">
                <TaoButton variant="ghost" tone="danger" icon="reset" @click="askReset">{{ t('result.reset') }}</TaoButton>
            </div>
        </div>
        <div v-else class="result__body">
            <div class="result__hero" aria-live="polite">
                <span class="result__label">{{ heroLabel }}</span>
                <strong class="result__value num">{{ heroValue }}</strong>
                <span v-if="isGoal" class="result__reached num">{{ t('result.reached', [money(result.final - (taxed ? result.tax : 0))]) }}</span>
            </div>

            <div class="result__stats">
                <div class="result__stat">
                    <span class="result__caption">{{ taxed ? t('result.incomeNet') : t('result.income') }}</span>
                    <strong class="result__income num">+{{ money(income(result)) }}</strong>
                    <span class="result__gain num">{{ t('result.gain', [`+${percent(gain)}`]) }}</span>
                </div>
                <div class="result__stat">
                    <span class="result__caption">{{ t('result.effective') }}</span>
                    <strong class="result__rate num">{{ t('result.perYear', [percent(result.effectiveRate)]) }}</strong>
                </div>
            </div>

            <TaoSparkline :values="balances" :label="t('result.growth')" tone="success" area dot :height="48" />

            <ShareBar :parts="parts.filter((part) => part.value > 0)" :label="t('result.share')" />

            <dl class="result__parts">
                <div v-for="part in parts" :key="part.id" class="result__part">
                    <dt><span class="result__dot" :style="{ background: part.color }" aria-hidden="true" />{{ part.label }}</dt>
                    <dd class="num">{{ money(part.value) }}</dd>
                </div>
                <template v-if="taxed">
                    <TaoDivider />
                    <div class="result__part result__part--strong">
                        <dt>{{ t('result.net') }}</dt>
                        <dd class="num">{{ money(income(result)) }}</dd>
                    </div>
                </template>
            </dl>

            <div class="result__growth">
                <span class="result__caption">{{ t('result.growth') }} · {{ plural('period', result.rows.length) }}</span>
                <span v-if="extra > 0" class="result__note">{{ t('result.extra', [money(extra)]) }}</span>
            </div>

            <TaoDivider class="result__divider" />

            <div class="result__actions">
                <TaoButton variant="ghost" tone="danger" icon="reset" @click="askReset">{{ t('result.reset') }}</TaoButton>
                <TaoButton variant="ghost" tone="neutral" icon="link" @click="copyLink">{{ t('result.copyLink') }}</TaoButton>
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

.result__reached,
.result__trouble {
    margin: 0;
    color: var(--tao-color-text);
}

.result__stats {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: var(--tao-space-4);
}

.result__stat {
    display: grid;
    gap: 2px;
    align-content: start;
}

.result__income,
.result__rate {
    color: var(--tao-color-text-strong);
    font-size: 20px;
    font-weight: 600;
}

.result__income,
.result__gain {
    color: var(--tao-color-success);
}

.result__gain {
    font-size: 13px;
}

.result__parts {
    display: grid;
    gap: var(--tao-space-3);
    margin: 0;
}

/* the same two columns as the stats above: a sum starts where «Эффективная ставка» starts, not at the far edge / те же две колонки, что у показателей выше: сумма начинается там же, где «Эффективная ставка», а не у дальнего края */
.result__part {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: var(--tao-space-4);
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

/* the divider brings its own margin on top of the gap of the body: without it the space is half as big (`size` is only for `variant="gap"`) / у разделителя свой отступ поверх зазора тела: без него места вдвое меньше (`size` только у `variant="gap"`) */
.result__divider {
    margin: 0;
}

.result__actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--tao-space-2);
    margin: 0 calc(-1 * var(--tao-space-3)) calc(-1 * var(--tao-space-2));
}
</style>
