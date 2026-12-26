<template>
  <Card>
    <CardHeader>
      <CardTitle>Your details</CardTitle>
      <CardDescription>Your time zone decides when a new day starts for budgets and reports.</CardDescription>
    </CardHeader>
    <CardContent>
      <Form :validation-schema="schema" :initial-values="{ name: user.name, timezone: user.timezone }"
        class="space-y-4" @submit="save">
        <FormField name="name" label="Name">
          <template #default="{ field, errorMessage }">
            <Input id="name" autocomplete="name" v-bind="field" :class="{ 'border-destructive': errorMessage }" />
          </template>
        </FormField>

        <FormField name="timezone" label="Time zone">
          <template #default="{ field }">
            <!-- A native list: phones and keyboards search its 400 names well. -->
            <select id="timezone" :name="field.name" :value="field.value"
              class="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring"
              @change="field.onChange" @blur="field.onBlur">
              <option v-for="zone in timezones" :key="zone" :value="zone">{{ zone.replaceAll('_', ' ') }}</option>
            </select>
          </template>
        </FormField>

        <Button type="submit" :disabled="saving">
          <Loader2 v-if="saving" class="mr-2 h-4 w-4 animate-spin" />
          Save
        </Button>
      </Form>
    </CardContent>
  </Card>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { Loader2 } from '@lucide/vue';
import { Form, type GenericObject, type SubmissionContext } from 'vee-validate';
import * as yup from 'yup';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { FormField } from '@/components/ui/form';
import { useFormSubmit } from '@/composables/useFormSubmit';
import { authService } from '@/services/auth.service';
import { useAuthStore } from '@/stores/auth';
import type { User } from '@/types';

const props = defineProps<{ user: User }>();

const authStore = useAuthStore();
const { saving, submit } = useFormSubmit();

const schema = yup.object({
  name: yup.string().trim().required('Please enter your name').max(255, 'Name must not exceed 255 characters'),
  timezone: yup.string().required('Please choose a time zone'),
});

// Some browsers only list India under its old name.
const timezones = computed(() => {
  const listed = Intl.supportedValuesOf('timeZone').map((zone) => (zone === 'Asia/Calcutta' ? 'Asia/Kolkata' : zone));
  return [...new Set([...listed, props.user.timezone])].sort();
});

const save = (values: GenericObject, form: SubmissionContext) =>
  submit(async () => {
    const response = await authService.updateProfile({ name: values.name.trim(), timezone: values.timezone });
    authStore.setUser(response.user);
    return response;
  }, form);
</script>
