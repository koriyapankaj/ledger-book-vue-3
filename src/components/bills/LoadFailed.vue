<template>
  <div class="space-y-3 py-8 text-center">
    <p class="text-muted-foreground">This could not be loaded.</p>
    <Button variant="outline" size="sm" @click="$emit('retry')">Try again</Button>
  </div>
</template>

<script setup lang="ts">
import { Button } from '@/components/ui/button';

defineEmits<{ retry: [] }>();
</script>
