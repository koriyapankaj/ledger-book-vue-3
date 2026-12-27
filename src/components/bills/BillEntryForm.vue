<template>
  <Form :validation-schema="schema" :initial-values="initialValues" class="space-y-4" @submit="save" v-slot="{ values }">
    <FormField name="quantity" :label="`Total of the day (${bill.unit}) *`">
      <template #default="{ field, errorMessage }">
        <Input id="quantity" v-bind="field" type="number" step="any" min="0.001" inputmode="decimal" placeholder="e.g., 0.5"
          :class="{ 'border-destructive': errorMessage }" />
      </template>
    </FormField>

    <FormField name="entry_date" label="Date *">
      <template #default="{ field, errorMessage }">
        <Input id="entry_date" v-bind="field" type="date" :max="today" :class="{ 'border-destructive': errorMessage }" />
      </template>
    </FormField>

    <FormField name="note" label="Note">
      <template #default="{ field, errorMessage }">
        <Input id="note" v-bind="field" :class="{ 'border-destructive': errorMessage }" />
      </template>
    </FormField>

    <p v-if="Number(values.quantity) > 0 && values.entry_date" class="text-sm text-muted-foreground">
      {{ Number(values.quantity) }} {{ bill.unit }} × {{ rupees(rateOn(values.entry_date)) }} =
      <span class="font-medium text-foreground">{{ rupees(Number(values.quantity) * rateOn(values.entry_date)) }}</span>
    </p>

    <div class="flex justify-end space-x-2 pt-2">
      <Button type="button" variant="outline" @click="$emit('cancel')">Cancel</Button>
      <Button type="submit" :disabled="saving">
        <Loader2 v-if="saving" class="mr-2 h-4 w-4 animate-spin" />
        {{ entry ? 'Save' : 'Add Entry' }}
      </Button>
    </div>
  </Form>
</template>

<script setup lang="ts">
import { Loader2 } from '@lucide/vue';
import { Form, type GenericObject, type SubmissionContext } from 'vee-validate';
import * as yup from 'yup';
import { Button } from '@/components/ui/button';
import { FormField } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useFormSubmit } from '@/composables/useFormSubmit';
import { billService, type BillAccount, type BillEntry } from '@/services/bill.service';
import { toDateInput } from '@/utils/date';
import { rupees } from '@/utils/format';
import { positiveNumber } from '@/utils/validation';

const props = defineProps<{
  bill: BillAccount;
  entry?: BillEntry | null;
  /** The day to add, today if left out */
  date?: string;
}>();
const emit = defineEmits<{ saved: [entry: BillEntry]; cancel: [] }>();

const { saving, submit } = useFormSubmit();
const today = toDateInput();

const initialValues = {
  entry_date: props.entry?.entry_date ?? props.date ?? today,
  quantity: props.entry?.quantity ?? '',
  note: props.entry?.note ?? '',
};

const schema = yup.object({
  entry_date: yup.string().required('Date is required'),
  quantity: positiveNumber('Quantity', 3),
  note: yup.string().nullable().max(255, 'Note must not exceed 255 characters'),
});

/** The last rate that had begun by that day. */
const rateOn = (day: string): number =>
  props.bill.rates.filter((rate) => !rate.effective_from || rate.effective_from <= day).at(-1)?.rate ?? props.bill.rate;

const save = (values: GenericObject, form: SubmissionContext) =>
  submit(async () => {
    const data = { entry_date: values.entry_date, quantity: Number(values.quantity), note: values.note || null };
    const response = props.entry
      ? await billService.updateEntry(props.entry.id, data)
      : await billService.addEntry(props.bill.id, data);
    emit('saved', response.entry);
    return response;
  }, form);
</script>
