<template>
  <Form :validation-schema="schema" :initial-values="initialValues" class="space-y-4 px-1" @submit="save">
    <FormField name="name" label="Name *">
      <template #default="{ field, errorMessage }">
        <Input id="name" v-bind="field" placeholder="e.g., Ramesh Milk" :class="{ 'border-destructive': errorMessage }" />
      </template>
    </FormField>

    <div class="grid gap-4 sm:grid-cols-2">
      <FormField name="unit" label="Unit *">
        <template #default="{ field, errorMessage }">
          <Input id="unit" v-bind="field" list="bill-units" autocomplete="off" placeholder="e.g., litre"
            :class="{ 'border-destructive': errorMessage }" />
          <datalist id="bill-units">
            <option v-for="unit in units" :key="unit" :value="unit" />
          </datalist>
        </template>
      </FormField>

      <FormField v-if="!bill" name="rate" label="Rate for one unit *">
        <template #default="{ field, errorMessage }">
          <div class="relative">
            <span class="absolute left-3 top-2 text-sm text-muted-foreground">₹</span>
            <Input id="rate" v-bind="field" type="number" step="0.01" min="0.01" inputmode="decimal" class="pl-7"
              placeholder="0.00" :class="{ 'border-destructive': errorMessage }" />
          </div>
        </template>
      </FormField>
    </div>

    <FormField name="category_id" label="Category *">
      <template #default="{ field, errorMessage }">
        <Select :model-value="field.value" @update:model-value="field.onChange">
          <SelectTrigger id="category_id" :class="{ 'border-destructive': errorMessage }">
            <SelectValue placeholder="Select category" />
          </SelectTrigger>
          <SelectContent>
            <template v-for="category in categories" :key="category.id">
              <SelectItem :value="String(category.id)" class="font-semibold">{{ category.name }}</SelectItem>
              <SelectItem v-for="child in category.children" :key="child.id" :value="String(child.id)" class="pl-6">
                {{ child.name }}
              </SelectItem>
            </template>
          </SelectContent>
        </Select>
        <p class="text-xs text-muted-foreground">The payment is counted in this category.</p>
      </template>
    </FormField>

    <FormField name="notes" label="Notes">
      <template #default="{ field, errorMessage }">
        <Textarea id="notes" v-bind="field" rows="2" :class="{ 'border-destructive': errorMessage }" />
      </template>
    </FormField>

    <div class="flex justify-end space-x-2 pt-2">
      <Button type="button" variant="outline" @click="$emit('cancel')">Cancel</Button>
      <Button type="submit" :disabled="saving">
        <Loader2 v-if="saving" class="mr-2 h-4 w-4 animate-spin" />
        {{ bill ? 'Save' : 'Add Bill Account' }}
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
import { Textarea } from '@/components/ui/textarea';
import { useFormSubmit } from '@/composables/useFormSubmit';
import { billService, type BillAccount } from '@/services/bill.service';
import { categoryService, type Category } from '@/services/category.service';
import { positiveNumber } from '@/utils/validation';

const props = defineProps<{ bill?: BillAccount | null }>();
const emit = defineEmits<{ saved: [bill: BillAccount]; cancel: [] }>();

const { saving, submit } = useFormSubmit();
const categories = ref<Category[]>([]);
const units = ['litre', 'packet', 'copy', 'piece', 'can', 'meal', 'kg'];

const initialValues = {
  name: props.bill?.name ?? '',
  unit: props.bill?.unit ?? '',
  rate: '',
  category_id: props.bill?.category_id ? String(props.bill.category_id) : '',
  notes: props.bill?.notes ?? '',
};

const schema = yup.object({
  name: yup.string().trim().required('Name is required').max(100, 'Name must not exceed 100 characters'),
  unit: yup.string().trim().required('Unit is required').max(20, 'Unit must not exceed 20 characters'),
  category_id: yup.string().required('Please select a category'),
  notes: yup.string().nullable().max(1000, 'Notes must not exceed 1000 characters'),
  ...(props.bill ? {} : { rate: positiveNumber('Rate', 2) }),
});

const save = (values: GenericObject, form: SubmissionContext) =>
  submit(async () => {
    const data = {
      name: values.name.trim(),
      unit: values.unit.trim(),
      category_id: Number(values.category_id),
      notes: values.notes || null,
    };
    const response = props.bill
      ? await billService.update(props.bill.id, data)
      : await billService.create({ ...data, rate: Number(values.rate) });
    emit('saved', response.bill_account);
    return response;
  }, form);

onMounted(async () => {
  try {
    const response = await categoryService.getAll({ type: 'expense', active_only: true });
    categories.value = response.categories.filter((category) => !category.parent_id);
  } catch (error) {
    console.error('Failed to fetch categories', error);
  }
});
</script>
