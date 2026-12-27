<template>
  <div v-if="loading" class="space-y-2">
    <Skeleton v-for="i in 5" :key="i" class="h-6 w-full" />
  </div>
  <table v-else class="w-full text-sm">
    <thead class="text-left text-muted-foreground">
      <tr>
        <th class="py-1 font-medium">Day</th>
        <th class="py-1 text-right font-medium">{{ unit }}</th>
        <th class="py-1 text-right font-medium">Rate</th>
        <th class="py-1 text-right font-medium">Amount</th>
      </tr>
    </thead>
    <tbody class="divide-y border-y">
      <tr v-for="entry in entries" :key="entry.id">
        <td class="py-1.5">
          {{ dayName(entry.entry_date) }}
          <span v-if="entry.note" class="block text-xs text-muted-foreground wrap-anywhere">{{ entry.note }}</span>
        </td>
        <td class="py-1.5 text-right">{{ entry.quantity }}</td>
        <td class="py-1.5 text-right">{{ rupees(entry.rate) }}</td>
        <td class="py-1.5 text-right">{{ rupees(entry.amount) }}</td>
      </tr>
    </tbody>
    <tfoot class="font-bold">
      <tr>
        <td class="py-2">{{ countOf(entries.length, 'day') }}</td>
        <td class="py-2 text-right">{{ quantity }}</td>
        <td></td>
        <td class="py-2 text-right">{{ rupees(transaction.amount) }}</td>
      </tr>
    </tfoot>
  </table>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/toast/use-toast';
import type { BillEntry } from '@/services/bill.service';
import { transactionService, type Transaction } from '@/services/transaction.service';
import { getErrorMessage } from '@/utils/errors';
import { countOf, dayName, rupees } from '@/utils/format';

/** The days that one bill payment settled. */
const props = defineProps<{ transaction: Transaction }>();

const { toast } = useToast();
const entries = ref<BillEntry[]>([]);
const loading = ref(true);

const unit = computed(() => props.transaction.bill?.unit);
// Added up in thousandths, because decimals leave crumbs such as 0.30000000000000004.
const quantity = computed(() => entries.value.reduce((sum, entry) => sum + Math.round(entry.quantity * 1000), 0) / 1000);

onMounted(async () => {
  try {
    const response = await transactionService.getById(props.transaction.id);
    entries.value = response.transaction.bill?.entries ?? [];
  } catch (error) {
    toast({ title: 'Error', description: getErrorMessage(error), variant: 'destructive' });
  } finally {
    loading.value = false;
  }
});
</script>
