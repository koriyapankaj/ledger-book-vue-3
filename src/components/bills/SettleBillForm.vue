<template>
  <Form :validation-schema="schema" :initial-values="{ account_id: '', payment_date: today }"
    class="space-y-4" @submit="save" v-slot="{ values, setFieldValue }">
    <div class="rounded-lg bg-muted p-4" aria-live="polite">
      <div v-if="!settlement" class="space-y-2">
        <Skeleton class="h-8 w-32" />
        <Skeleton class="h-4 w-48" />
      </div>
      <template v-else-if="settlement.days > 0">
        <p class="text-2xl font-bold">{{ rupees(settlement.amount) }}</p>
        <p class="text-sm text-muted-foreground">
          {{ countOf(settlement.days, 'day') }} · {{ settlement.quantity }} {{ bill.unit }} ·
          {{ dayName(settlement.from!) }} to {{ dayName(settlement.to!) }}
        </p>
        <p v-for="part in settlement.rates.length > 1 ? settlement.rates : []" :key="part.rate"
          class="text-sm text-muted-foreground">
          {{ part.quantity }} {{ bill.unit }} × {{ rupees(part.rate) }} = {{ rupees(part.amount) }}
        </p>
      </template>
      <p v-else class="text-sm">Nothing is due until {{ dayName(settlement.up_to) }}.</p>
    </div>

    <FormField name="up_to" label="Bill until *">
      <template #default="{ errorMessage }">
        <Input id="up_to" type="date" :max="today" :model-value="upTo"
          :class="{ 'border-destructive': errorMessage }"
          @update:model-value="(day) => day && load(String(day))" />
        <p class="text-xs text-muted-foreground">Unpaid days after this stay due.</p>
      </template>
    </FormField>

    <FormField name="account_id" label="Paid from *">
      <template #default="{ field, errorMessage }">
        <Select :model-value="field.value" @update:model-value="(id) => setFieldValue('account_id', id)">
          <SelectTrigger id="account_id" :class="{ 'border-destructive': errorMessage || tooLittle(values.account_id) }">
            <SelectValue placeholder="Select account" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem v-for="account in accounts" :key="account.id" :value="String(account.id)">
              {{ account.name }} <span class="ml-2 text-xs text-muted-foreground">{{ rupees(account.balance) }}</span>
            </SelectItem>
          </SelectContent>
        </Select>
        <p v-if="tooLittle(values.account_id)" class="text-xs text-destructive">This account has too little money.</p>
      </template>
    </FormField>

    <FormField name="payment_date" label="Payment date *">
      <template #default="{ field, errorMessage }">
        <Input id="payment_date" v-bind="field" type="date" :max="today" :class="{ 'border-destructive': errorMessage }" />
        <p class="text-xs text-muted-foreground">The expense counts on this day.</p>
      </template>
    </FormField>

    <div class="flex justify-end space-x-2 pt-2">
      <Button type="button" variant="outline" @click="$emit('cancel')">Cancel</Button>
      <Button type="submit" :disabled="saving || !settlement?.days || tooLittle(values.account_id)">
        <Loader2 v-if="saving" class="mr-2 h-4 w-4 animate-spin" />
        {{ settlement?.days ? `Pay ${rupees(settlement.amount)}` : 'Pay' }}
      </Button>
    </div>
  </Form>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { Loader2 } from '@lucide/vue';
import { Form, type GenericObject, type SubmissionContext } from 'vee-validate';
import * as yup from 'yup';
import { Button } from '@/components/ui/button';
import { FormField } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/toast/use-toast';
import { useFormSubmit } from '@/composables/useFormSubmit';
import { accountService, type Account } from '@/services/account.service';
import { billService, type BillAccount, type BillSettlement } from '@/services/bill.service';
import { toDateInput } from '@/utils/date';
import { getErrorMessage } from '@/utils/errors';
import { countOf, dayName, rupees } from '@/utils/format';

const props = defineProps<{ bill: BillAccount }>();
const emit = defineEmits<{ saved: []; cancel: [] }>();

const { toast } = useToast();
const { saving, submit } = useFormSubmit();
const accounts = ref<Account[]>([]);
const settlement = ref<BillSettlement | null>(null);
const today = toDateInput();

const schema = yup.object({
  account_id: yup.string().required('Please select an account'),
  payment_date: yup.string().required('Payment date is required'),
});

/** The day in the field. It stays while the total loads, so that typing a date is not interrupted. */
const upTo = ref('');
let lastRequest = 0;

/** Without a day the server picks the end of last month. */
const load = async (day?: string) => {
  const request = ++lastRequest;
  settlement.value = null;
  if (day) upTo.value = day;
  try {
    const response = await billService.getSettlement(props.bill.id, day);
    // A slower answer to an older question must not win.
    if (request !== lastRequest) return;
    settlement.value = response.settlement;
    upTo.value = response.settlement.up_to;
  } catch (error) {
    toast({ title: 'Error', description: getErrorMessage(error), variant: 'destructive' });
  }
};

const tooLittle = (accountId: string): boolean => {
  const account = accounts.value.find((one) => String(one.id) === accountId);
  return !!account && !!settlement.value && account.balance < settlement.value.amount;
};

const save = async (values: GenericObject, form: SubmissionContext) => {
  const shown = settlement.value;
  if (!shown?.days) return;

  const paid = await submit(
    () =>
      billService.settle(props.bill.id, {
        account_id: Number(values.account_id),
        up_to: shown.up_to,
        payment_date: values.payment_date,
        expected_amount: shown.amount,
      }),
    form
  );
  if (paid) {
    emit('saved');
  } else {
    // The total may have changed meanwhile, for example by voice.
    await load(shown.up_to);
  }
};

onMounted(async () => {
  void load();
  try {
    const response = await accountService.getAll({ type: 'asset', active_only: true });
    accounts.value = response.accounts;
  } catch (error) {
    console.error('Failed to fetch accounts', error);
  }
});
</script>
