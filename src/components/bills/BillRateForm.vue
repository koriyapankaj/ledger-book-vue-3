<template>
  <Form :validation-schema="schema" :initial-values="{ rate: '', effective_from: today, from_start: false }"
    class="space-y-4" @submit="save" v-slot="{ values }">
    <FormField name="rate" :label="`New rate for one ${bill.unit} *`">
      <template #default="{ field, errorMessage }">
        <div class="relative">
          <span class="absolute left-3 top-2 text-sm text-muted-foreground">₹</span>
          <Input id="rate" v-bind="field" type="number" step="0.01" min="0.01" inputmode="decimal" class="pl-7"
            :placeholder="bill.rate.toFixed(2)" :class="{ 'border-destructive': errorMessage }" />
        </div>
      </template>
    </FormField>

    <FormField v-if="!values.from_start" name="effective_from" label="First day of the new rate *">
      <template #default="{ field, errorMessage }">
        <Input id="effective_from" v-bind="field" type="date" :class="{ 'border-destructive': errorMessage }" />
      </template>
    </FormField>

    <FormField name="from_start">
      <template #default="{ field }">
        <div class="flex items-center space-x-2">
          <Checkbox id="from_start" :model-value="field.value === true"
            @update:model-value="(value) => field.onChange(value === true)" />
          <Label for="from_start">The first rate was wrong, correct it from the start</Label>
        </div>
      </template>
    </FormField>

    <p class="text-sm text-muted-foreground">
      Unpaid days from that day on get the new rate. Older days and settled days keep theirs.
    </p>

    <div v-if="bill.rates.length > 1" class="rounded-lg border p-3 text-sm">
      <p class="mb-2 font-medium">Rate history</p>
      <div v-for="rate in bill.rates" :key="rate.effective_from ?? 'start'" class="flex justify-between py-0.5">
        <span class="text-muted-foreground">{{ rate.effective_from ? `From ${dayName(rate.effective_from)}` : 'From the start' }}</span>
        <span>{{ rupees(rate.rate) }}</span>
      </div>
    </div>

    <div class="flex justify-end space-x-2 pt-2">
      <Button type="button" variant="outline" @click="$emit('cancel')">Cancel</Button>
      <Button type="submit" :disabled="saving">
        <Loader2 v-if="saving" class="mr-2 h-4 w-4 animate-spin" />
        Save Rate
      </Button>
    </div>
  </Form>
</template>

<script setup lang="ts">
import { Loader2 } from '@lucide/vue';
import { Form, type GenericObject, type SubmissionContext } from 'vee-validate';
import * as yup from 'yup';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { FormField } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useFormSubmit } from '@/composables/useFormSubmit';
import { billService, type BillAccount } from '@/services/bill.service';
import { toDateInput } from '@/utils/date';
import { countOf, dayName, rupees } from '@/utils/format';
import { positiveNumber } from '@/utils/validation';

const props = defineProps<{ bill: BillAccount }>();
const emit = defineEmits<{ saved: [bill: BillAccount]; cancel: [] }>();

const { saving, submit } = useFormSubmit();
const today = toDateInput();

const schema = yup.object({
  rate: positiveNumber('Rate', 2),
  effective_from: yup.string().when('from_start', {
    is: true,
    then: (day) => day.optional(),
    otherwise: (day) => day.required('Date is required'),
  }),
});

const save = (values: GenericObject, form: SubmissionContext) =>
  submit(async () => {
    const response = await billService.setRate(props.bill.id, Number(values.rate), values.from_start ? null : values.effective_from);
    emit('saved', response.bill_account);
    return { message: `Rate saved. ${countOf(response.changed_days, 'unpaid day')} changed.` };
  }, form);
</script>
