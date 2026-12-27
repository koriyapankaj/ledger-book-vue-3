<template>
  <AuthLayout>
    <div class="space-y-6">
      <!-- Header -->
      <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 class="text-3xl font-bold wrap-break-word">Monthly Bills</h1>
          <p class="text-muted-foreground">Things you take daily and pay together later</p>
        </div>
        <Button class="w-full sm:w-auto" @click="isAddOpen = true">
          <Plus class="mr-2 h-4 w-4" />
          Add Bill Account
        </Button>
      </div>

      <!-- Total -->
      <Card>
        <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle class="text-sm font-medium">Total Due</CardTitle>
          <ReceiptText class="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <Skeleton v-if="loading" class="h-8 w-32" />
          <div v-else class="text-2xl font-bold">{{ failed ? '–' : rupees(totalDue) }}</div>
        </CardContent>
      </Card>

      <div v-if="bills.some((bill) => !bill.is_active)" class="flex items-center space-x-2">
        <Checkbox id="show_archived" v-model="showArchived" />
        <Label for="show_archived">Show archived</Label>
      </div>

      <!-- Bill accounts -->
      <div v-if="loading" class="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Skeleton v-for="i in 3" :key="i" class="h-48 w-full rounded-xl" />
      </div>

      <LoadFailed v-else-if="failed" @retry="reload" />

      <div v-else-if="shownBills.length === 0" class="py-8 text-center">
        <p class="text-muted-foreground">No bill accounts yet. Add one for milk, a newspaper, ironing or water cans.</p>
      </div>

      <div v-else class="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Card v-for="bill in shownBills" :key="bill.id" class="flex flex-col transition-shadow hover:shadow-lg">
          <router-link :to="`/monthly-bills/${bill.id}`" class="flex-1">
            <CardHeader>
              <div class="flex items-start justify-between gap-2">
                <CardTitle class="text-lg wrap-anywhere">{{ bill.name }}</CardTitle>
                <Badge v-if="!bill.is_active" variant="secondary">Archived</Badge>
              </div>
              <p class="text-sm text-muted-foreground">
                {{ rupees(bill.rate) }} / {{ bill.unit }}<template v-if="bill.category"> · {{ bill.category.name }}</template>
              </p>
            </CardHeader>
            <CardContent class="space-y-1">
              <p class="text-xl font-bold">Due: {{ rupees(bill.due) }}</p>
              <p v-for="month in bill.due_months" :key="month.month" class="flex justify-between text-sm text-muted-foreground">
                <span>{{ monthName(month.month) }}{{ month.month === thisMonth ? ' so far' : '' }}</span>
                <span>{{ rupees(month.amount) }}</span>
              </p>
            </CardContent>
          </router-link>
          <CardContent v-if="bill.is_active">
            <Button variant="outline" size="sm" class="w-full" @click="entryBill = bill">
              <Plus class="mr-2 h-4 w-4" />
              Add Entry
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>

    <Dialog v-model:open="isAddOpen">
      <DialogContent class="max-h-[90vh] max-w-[95vw] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Add Bill Account</DialogTitle>
          <DialogDescription>One for each vendor. If a vendor has several prices, add one for each price.</DialogDescription>
        </DialogHeader>
        <BillAccountForm @saved="onSaved" @cancel="isAddOpen = false" />
      </DialogContent>
    </Dialog>

    <Dialog :open="!!entryBill" @update:open="(open) => !open && (entryBill = null)">
      <DialogContent class="max-w-[95vw] sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add Entry</DialogTitle>
          <DialogDescription>{{ entryBill?.name }}</DialogDescription>
        </DialogHeader>
        <BillEntryForm v-if="entryBill" :bill="entryBill" @saved="onSaved" @cancel="entryBill = null" />
      </DialogContent>
    </Dialog>
  </AuthLayout>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { Plus, ReceiptText } from '@lucide/vue';
import AuthLayout from '@/layouts/AuthLayout.vue';
import BillAccountForm from '@/components/bills/BillAccountForm.vue';
import BillEntryForm from '@/components/bills/BillEntryForm.vue';
import LoadFailed from '@/components/bills/LoadFailed.vue';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/toast/use-toast';
import { billService, type BillAccount } from '@/services/bill.service';
import { toDateInput } from '@/utils/date';
import { getErrorMessage } from '@/utils/errors';
import { monthName, rupees } from '@/utils/format';

const { toast } = useToast();

const bills = ref<BillAccount[]>([]);
const totalDue = ref(0);
const loading = ref(true);
const failed = ref(false);
const showArchived = ref(false);
const isAddOpen = ref(false);
/** The bill account that gets a new entry */
const entryBill = ref<BillAccount | null>(null);
const thisMonth = toDateInput().slice(0, 7);

const shownBills = computed(() => bills.value.filter((bill) => bill.is_active || showArchived.value));

const fetchBills = async () => {
  try {
    const response = await billService.getAll();
    bills.value = response.bill_accounts;
    totalDue.value = response.total_due;
    failed.value = false;
  } catch (error) {
    failed.value = true;
    toast({ title: 'Error', description: getErrorMessage(error), variant: 'destructive' });
  } finally {
    loading.value = false;
  }
};

const reload = () => {
  loading.value = true;
  void fetchBills();
};

const onSaved = () => {
  isAddOpen.value = false;
  entryBill.value = null;
  void fetchBills();
};

onMounted(fetchBills);
</script>
