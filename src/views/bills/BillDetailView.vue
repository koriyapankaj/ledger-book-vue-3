<template>
  <AuthLayout>
    <div class="space-y-6">
      <router-link to="/monthly-bills" class="inline-flex items-center text-sm text-muted-foreground hover:text-foreground">
        <ChevronLeft class="mr-1 h-4 w-4" />
        Monthly Bills
      </router-link>

      <div v-if="!bill" class="space-y-6">
        <Skeleton class="h-10 w-64" />
        <Skeleton class="h-32 w-full rounded-xl" />
        <Skeleton class="h-64 w-full rounded-xl" />
      </div>

      <template v-else>
        <!-- Header -->
        <div class="flex items-start justify-between gap-2">
          <div class="min-w-0">
            <h1 class="text-3xl font-bold wrap-anywhere">{{ bill.name }}</h1>
            <p class="text-muted-foreground">
              {{ rupees(bill.rate) }} / {{ bill.unit }}<template v-if="bill.category"> · {{ bill.category.name }}</template>
            </p>
            <p v-if="bill.notes" class="mt-1 text-sm text-muted-foreground wrap-anywhere">{{ bill.notes }}</p>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger as-child>
              <Button variant="ghost" size="icon" aria-label="More actions">
                <MoreVertical class="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem @click="openDialog = 'edit'">
                <Pencil class="mr-2 h-4 w-4" />
                Edit
              </DropdownMenuItem>
              <DropdownMenuItem @click="openDialog = 'rate'">
                <IndianRupee class="mr-2 h-4 w-4" />
                Change Rate
              </DropdownMenuItem>
              <DropdownMenuItem @click="setActive(!bill.is_active)">
                <component :is="bill.is_active ? Archive : ArchiveRestore" class="mr-2 h-4 w-4" />
                {{ bill.is_active ? 'Archive' : 'Restore' }}
              </DropdownMenuItem>
              <DropdownMenuItem class="text-destructive" @click="deleteBill">
                <Trash2 class="mr-2 h-4 w-4" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <p v-if="!bill.is_active" class="rounded-lg border p-3 text-sm">
          This bill account is archived. Restore it to add entries.
        </p>

        <!-- Due -->
        <Card>
          <CardContent class="flex flex-col gap-4 pt-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p class="text-2xl font-bold">Due: {{ rupees(bill.due) }}</p>
              <button v-for="due in bill.due_months" :key="due.month" type="button"
                class="mr-4 text-sm text-muted-foreground underline-offset-4 hover:underline" @click="month = due.month">
                {{ monthName(due.month) }}{{ due.month === thisMonth ? ' so far' : '' }}: {{ rupees(due.amount) }}
              </button>
            </div>
            <div class="flex gap-2">
              <Button v-if="bill.is_active" variant="outline" class="flex-1" @click="addEntry()">
                <Plus class="mr-2 h-4 w-4" />
                Add Entry
              </Button>
              <Button class="flex-1" :disabled="bill.due_days === 0" @click="openDialog = 'settle'">Settle</Button>
            </div>
          </CardContent>
        </Card>

        <!-- Days of one month -->
        <Card>
          <CardHeader>
            <div class="flex items-center justify-between">
              <Button variant="ghost" size="icon" aria-label="Previous month" @click="month = nextMonth(-1)">
                <ChevronLeft class="h-4 w-4" />
              </Button>
              <CardTitle class="text-lg">{{ monthName(month) }}</CardTitle>
              <Button variant="ghost" size="icon" aria-label="Next month" :disabled="month >= thisMonth"
                @click="month = nextMonth(1)">
                <ChevronRight class="h-4 w-4" />
              </Button>
            </div>
            <p v-if="total && !daysFailed" class="text-center text-sm text-muted-foreground">
              {{ countOf(total.days, 'day') }} · {{ total.quantity }} {{ bill.unit }} · {{ rupees(total.amount) }}
            </p>
          </CardHeader>
          <CardContent class="px-4 sm:px-6">
            <div v-if="loadingDays" class="space-y-2">
              <Skeleton v-for="i in 6" :key="i" class="h-12 w-full" />
            </div>
            <LoadFailed v-else-if="daysFailed" @retry="reloadDays" />
            <ul v-else class="divide-y">
              <li v-for="{ day, entry } in days" :key="day" class="flex min-h-12 items-center gap-2 py-1 text-sm sm:gap-3">
                <span class="w-21 shrink-0 text-muted-foreground sm:w-24">{{ weekdayName(day) }}</span>

                <template v-if="entry">
                  <div class="min-w-0 flex-1">
                    <p>
                      <span class="font-medium">{{ entry.quantity }} {{ bill.unit }}</span>
                      <span class="text-muted-foreground"> × {{ rupees(entry.rate) }}</span>
                    </p>
                    <p v-if="entry.note" class="text-xs text-muted-foreground wrap-anywhere">{{ entry.note }}</p>
                    <p v-if="entry.paid_on" class="text-xs text-green-600">Paid on {{ dayName(entry.paid_on) }}</p>
                  </div>
                  <span class="font-medium whitespace-nowrap">{{ rupees(entry.amount) }}</span>
                  <div class="flex shrink-0 justify-end sm:w-18">
                    <Lock v-if="entry.paid_on" class="mr-2.5 h-4 w-4 text-muted-foreground" aria-label="Settled" />
                    <template v-else>
                      <Button variant="ghost" size="icon" :aria-label="`Edit ${dayName(day)}`" @click="editEntry(entry)">
                        <Pencil class="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" :aria-label="`Delete ${dayName(day)}`" @click="deleteEntry(entry)">
                        <Trash2 class="h-4 w-4" />
                      </Button>
                    </template>
                  </div>
                </template>

                <template v-else>
                  <span class="flex-1 text-muted-foreground">No entry</span>
                  <Button v-if="bill.is_active" variant="ghost" size="sm" :aria-label="`Add ${dayName(day)}`" @click="addEntry(day)">
                    <Plus class="mr-1 h-4 w-4" />
                    Add
                  </Button>
                </template>
              </li>
            </ul>
          </CardContent>
        </Card>

        <Dialog :open="openDialog !== null" @update:open="(open) => !open && (openDialog = null)">
          <DialogContent class="max-h-[90vh] max-w-[95vw] overflow-y-auto sm:max-w-md">
            <DialogHeader>
              <DialogTitle>{{ dialogTitle }}</DialogTitle>
              <DialogDescription>{{ bill.name }}</DialogDescription>
            </DialogHeader>
            <BillEntryForm v-if="openDialog === 'entry'" :bill="bill" :entry="editingEntry" :date="newDate" @saved="onEntrySaved"
              @cancel="openDialog = null" />
            <SettleBillForm v-else-if="openDialog === 'settle'" :bill="bill" @saved="onSettled" @cancel="openDialog = null" />
            <BillRateForm v-else-if="openDialog === 'rate'" :bill="bill" @saved="refresh" @cancel="openDialog = null" />
            <BillAccountForm v-else-if="openDialog === 'edit'" :bill="bill" @saved="refresh" @cancel="openDialog = null" />
          </DialogContent>
        </Dialog>
      </template>
    </div>
  </AuthLayout>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import {
  Archive,
  ArchiveRestore,
  ChevronLeft,
  ChevronRight,
  IndianRupee,
  Lock,
  MoreVertical,
  Pencil,
  Plus,
  Trash2,
} from '@lucide/vue';
import AuthLayout from '@/layouts/AuthLayout.vue';
import BillAccountForm from '@/components/bills/BillAccountForm.vue';
import BillEntryForm from '@/components/bills/BillEntryForm.vue';
import BillRateForm from '@/components/bills/BillRateForm.vue';
import SettleBillForm from '@/components/bills/SettleBillForm.vue';
import LoadFailed from '@/components/bills/LoadFailed.vue';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/toast/use-toast';
import { useFormSubmit } from '@/composables/useFormSubmit';
import { billService, type BillAccount, type BillEntry, type BillTotal } from '@/services/bill.service';
import { useAuthStore } from '@/stores/auth';
import { toDateInput } from '@/utils/date';
import { getErrorMessage } from '@/utils/errors';
import { countOf, dayName, monthName, rupees, weekdayName } from '@/utils/format';

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();
const { toast } = useToast();
const { submit } = useFormSubmit();

const today = toDateInput();
const thisMonth = today.slice(0, 7);

const billId = computed(() => Number(route.params.id));
const bill = ref<BillAccount | null>(null);
const month = ref(thisMonth);
const entries = ref<BillEntry[]>([]);
const total = ref<BillTotal | null>(null);
const loadingDays = ref(true);
/** Without this, days that could not be loaded would look like days without an entry. */
const daysFailed = ref(false);

const openDialog = ref<'entry' | 'settle' | 'rate' | 'edit' | null>(null);
const editingEntry = ref<BillEntry | null>(null);
const newDate = ref<string>();

const dialogTitle = computed(() => {
  switch (openDialog.value) {
    case 'settle': return 'Settle';
    case 'rate': return 'Change Rate';
    case 'edit': return 'Edit Bill Account';
    default: return editingEntry.value ? 'Edit Entry' : 'Add Entry';
  }
});

/** The month before (-1) or after (1) the shown one. */
const nextMonth = (step: number): string => {
  const [year = 0, number = 1] = month.value.split('-').map(Number);
  return toDateInput(new Date(year, number - 1 + step, 1)).slice(0, 7);
};

/** Every day of the month until today, newest first, so that a forgotten one is easy to see. */
const days = computed(() => {
  const [year = 0, number = 1] = month.value.split('-').map(Number);
  const length = new Date(year, number, 0).getDate();
  const byDay = new Map(entries.value.map((entry) => [entry.entry_date, entry]));

  return Array.from({ length }, (_, index) => `${month.value}-${String(length - index).padStart(2, '0')}`)
    .filter((day) => day <= today)
    .map((day) => ({ day, entry: byDay.get(day) }));
});

const showError = (error: unknown) =>
  toast({ title: 'Error', description: getErrorMessage(error), variant: 'destructive' });

const fetchBill = async () => {
  try {
    bill.value = (await billService.getById(billId.value)).bill_account;
  } catch (error) {
    showError(error);
    void router.replace('/monthly-bills');
  }
};

let lastRequest = 0;

const fetchDays = async () => {
  const request = ++lastRequest;
  try {
    const response = await billService.getEntries(billId.value, month.value);
    if (request !== lastRequest) return;
    entries.value = response.entries;
    total.value = response.total;
    daysFailed.value = false;
  } catch (error) {
    if (request !== lastRequest) return;
    daysFailed.value = true;
    showError(error);
  } finally {
    if (request === lastRequest) loadingDays.value = false;
  }
};

const reloadDays = () => {
  loadingDays.value = true;
  void fetchDays();
};

const refresh = async () => {
  openDialog.value = null;
  await Promise.all([fetchBill(), fetchDays()]);
};

const addEntry = (day?: string) => {
  editingEntry.value = null;
  newDate.value = day;
  openDialog.value = 'entry';
};

const editEntry = (entry: BillEntry) => {
  editingEntry.value = entry;
  openDialog.value = 'entry';
};

const onEntrySaved = (entry: BillEntry) => {
  // Show the day that was just saved, also if it is in another month.
  month.value = entry.entry_date.slice(0, 7);
  void refresh();
};

const deleteEntry = async (entry: BillEntry) => {
  if (!confirm(`Delete the entry of ${dayName(entry.entry_date)}?`)) return;
  if (await submit(() => billService.deleteEntry(entry.id))) await refresh();
};

const onSettled = async () => {
  await refresh();
  // The balances in the side menu changed too.
  await authStore.fetchUser();
};

const setActive = async (active: boolean) => {
  if (await submit(() => billService.update(billId.value, { is_active: active }))) await refresh();
};

const deleteBill = async () => {
  if (!confirm(`Delete "${bill.value?.name}"?`)) return;
  if (await submit(() => billService.delete(billId.value))) void router.replace('/monthly-bills');
};

watch(month, reloadDays);

watch(
  billId,
  (id) => {
    if (!id) return; // Leaving the page
    bill.value = null;
    loadingDays.value = true;
    void fetchBill();
    void fetchDays();
  },
  { immediate: true }
);
</script>
