<template>
  <FormField name="password" label="New password">
    <template #default="{ field, errorMessage }">
      <Input id="password" type="password" autocomplete="new-password" v-bind="field"
        :class="{ 'border-destructive': errorMessage }" />
      <p v-if="!errorMessage" class="text-xs text-muted-foreground">
        At least 8 characters, with a capital letter, a small letter and a number.
      </p>
    </template>
  </FormField>

  <FormField name="password_confirmation" label="Repeat new password">
    <template #default="{ field, errorMessage }">
      <Input id="password_confirmation" type="password" autocomplete="new-password" v-bind="field"
        :class="{ 'border-destructive': errorMessage }" />
    </template>
  </FormField>
</template>

<script setup lang="ts">
import { Input } from '@/components/ui/input';
import { FormField } from '@/components/ui/form';
</script>
