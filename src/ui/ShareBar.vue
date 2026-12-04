<script setup lang="ts">
/**
 * One bar split into the parts of a whole (put in, interest): the widths are the shares. Decoration for the eye; the numbers
 * are said in the list beside it, so a screen reader gets a short summary only.
 * Одна полоса, поделённая на части целого: ширина это доля. Для глаза; числа сказаны в списке рядом.
 */
import { computed } from 'vue';

const props = defineProps<{
    parts: { id: string; value: number; color: string }[];
    label: string;
}>();

const total = computed(() => props.parts.reduce((sum, part) => sum + Math.max(0, part.value), 0));
</script>

<template>
    <div class="share" role="img" :aria-label="label">
        <span
            v-for="part in parts"
            :key="part.id"
            class="share__part"
            :style="{ flexGrow: total ? part.value / total : 0, background: part.color }"
        />
    </div>
</template>

<style scoped>
.share {
    display: flex;
    gap: 3px;
    height: 10px;
    overflow: hidden;
    border-radius: 999px;
    background: var(--tao-color-surface-sunken);
}

.share__part {
    flex-basis: 0;
    /* A small share is still a whole pill, not a sliver clipped by the round end of the bar.
       Малая доля всё равно целая пилюля, а не обрезок под круглым концом полосы. */
    min-width: 16px;
    border-radius: 999px;
    transition: flex-grow 0.3s ease;
}

@media (prefers-reduced-motion: reduce) {
    .share__part {
        transition: none;
    }
}
</style>
