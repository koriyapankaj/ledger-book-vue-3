<template>
    <form @submit="onSubmit" class="space-y-4">
        <div class="grid gap-4 md:grid-cols-2">
            <!-- Category Selection -->
            <FormField name="category_id" v-slot="{ field, errorMessage }">
                <div class="md:col-span-2 space-y-2">
                    <Label for="category_id" :class="{ 'text-destructive': errorMessage }">Category <span
                            class="text-red-500">*</span></Label>
                    <Select :model-value="field.value" @update:model-value="handleCategoryChange">
                        <SelectTrigger :class="{ 'border-destructive': errorMessage }">
                            <SelectValue placeholder="Select category" />
                        </SelectTrigger>
                        <SelectContent>
                            <div v-for="category in expenseCategories" :key="category.id">
                                <!-- Parent Category -->
                                <SelectItem :value="category.id.toString()" class="font-semibold">
                                    <div class="flex items-center justify-between w-full">
                                        <div class="flex items-center">
                                            <component :is="getCategoryIcon(category.icon)" class="mr-2 h-4 w-4" />
                                            {{ category.name }}
                                        </div>
                                        <Badge v-if="category.has_children" variant="outline" class="ml-2 text-xs">
                                            Has subcategories
                                        </Badge>
                                    </div>
                                </SelectItem>
                                <!-- Child Categories -->
                                <SelectItem v-for="child in category.children" :key="child.id"
                                    :value="child.id.toString()" class="pl-8">
                                    {{ child.name }}
                                </SelectItem>
                            </div>
                        </SelectContent>
                    </Select>
                    <p class="text-xs text-muted-foreground">
                        Select the expense category you want to set a budget for
                    </p>
                </div>
            </FormField>

            <!-- Include Subcategories Checkbox (Only for parent categories with children) -->
            <FormField v-if="selectedCategoryHasChildren" name="include_subcategories" v-slot="{ field }">
                <div class="md:col-span-2 space-y-2">
                    <div
                        class="flex items-start space-x-3 p-4 rounded-lg border-2 border-dashed bg-muted/50 hover:bg-muted/80 transition-colors">
                        <Checkbox id="include_subcategories" :model-value="field.value === true"
                            @update:model-value="(value) => field.onChange(value === true)" class="mt-1" />
                        <div class="flex-1 space-y-1.5">
                            <Label for="include_subcategories"
                                class="text-sm font-medium cursor-pointer flex items-center">
                                <Layers class="w-4 h-4 mr-2" />
                                Include subcategory expenses
                            </Label>
                            <p class="text-xs text-muted-foreground leading-relaxed">
                                When enabled, expenses from all subcategories will count toward this budget.
                            </p>
                            <div v-if="field.value && subcategoryNames" class="mt-2 pt-2 border-t">
                                <p class="text-xs font-medium text-foreground mb-1">Included subcategories:</p>
                                <div class="flex flex-wrap gap-1">
                                    <Badge v-for="(name, index) in subcategoryNamesList" :key="index" variant="secondary"
                                        class="text-xs">
                                        {{ name }}
                                    </Badge>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </FormField>

            <!-- Amount -->
            <FormField name="amount" v-slot="{ field, errorMessage }">
                <Label for="amount" :class="{ 'text-destructive': errorMessage }">Budget Amount <span
                        class="text-red-500">*</span></Label>
                <div class="relative">
                    <span class="absolute left-3 top-2.5 text-muted-foreground">₹</span>
                    <Input id="amount" :model-value="field.value" @update:model-value="field.onChange" type="number"
                        step="0.01" min="0.01" class="pl-8" placeholder="0.00"
                        :class="{ 'border-destructive': errorMessage }" />
                </div>
            </FormField>

            <!-- Period -->
            <FormField name="period" v-slot="{ field, errorMessage }">
                <Label for="period" :class="{ 'text-destructive': errorMessage }">Period <span
                        class="text-red-500">*</span></Label>
                <Select :model-value="field.value" @update:model-value="field.onChange">
                    <SelectTrigger :class="{ 'border-destructive': errorMessage }">
                        <SelectValue placeholder="Select period" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="daily">Daily</SelectItem>
                        <SelectItem value="weekly">Weekly</SelectItem>
                        <SelectItem value="monthly">Monthly</SelectItem>
                        <SelectItem value="yearly">Yearly</SelectItem>
                    </SelectContent>
                </Select>
            </FormField>

            <!-- Start Date -->
            <FormField name="start_date" v-slot="{ field, errorMessage }">
                <Label for="start_date" :class="{ 'text-destructive': errorMessage }">Start Date <span
                        class="text-red-500">*</span></Label>
                <Input id="start_date" :model-value="field.value" @update:model-value="field.onChange" type="date"
                    :class="{ 'border-destructive': errorMessage }" />
            </FormField>

            <!-- End Date -->
            <FormField name="end_date" v-slot="{ field, errorMessage }">
                <Label for="end_date" :class="{ 'text-destructive': errorMessage }">End Date</Label>
                <Input id="end_date" :model-value="field.value" @update:model-value="field.onChange" type="date"
                    :min="values.start_date" :class="{ 'border-destructive': errorMessage }" />
                <p class="text-xs text-muted-foreground">
                    Leave empty for a recurring budget
                </p>
            </FormField>
        </div>

        <!-- Active Checkbox (only when editing) -->
        <FormField v-if="budget" name="is_active" v-slot="{ field }">
            <div class="flex items-center space-x-2">
                <Checkbox id="is_active" :model-value="field.value === true"
                    @update:model-value="(value) => field.onChange(value === true)" />
                <Label for="is_active">Active</Label>
            </div>
        </FormField>

        <!-- Budget Preview -->
        <Card class="bg-linear-to-br from-primary/5 to-primary/10 border-primary/20">
            <CardHeader>
                <CardTitle class="text-sm flex items-center">
                    <Eye class="w-4 h-4 mr-2" />
                    Budget Summary
                </CardTitle>
            </CardHeader>
            <CardContent class="space-y-3 text-sm">
                <div class="flex justify-between items-start">
                    <span class="text-muted-foreground">Category:</span>
                    <div class="text-right">
                        <span class="font-medium">{{ getSelectedCategoryName() }}</span>
                        <div v-if="values.include_subcategories && subcategoryNames" class="mt-1">
                            <Badge variant="outline" class="text-xs">
                                + {{ subcategoryCount }} subcategories
                            </Badge>
                        </div>
                    </div>
                </div>

                <div v-if="values.include_subcategories && subcategoryNames" class="flex justify-between items-start">
                    <span class="text-muted-foreground text-xs">Includes:</span>
                    <span class="font-medium text-xs text-right max-w-[200px]">{{ subcategoryNames }}</span>
                </div>

                <Separator />

                <div class="flex justify-between items-center">
                    <span class="text-muted-foreground">Budget Amount:</span>
                    <span class="font-bold text-xl text-primary">₹{{ formatNumber(Number(values.amount) || 0) }}</span>
                </div>

                <div class="flex justify-between">
                    <span class="text-muted-foreground">Period:</span>
                    <span class="font-medium">{{ formatPeriod(values.period) }}</span>
                </div>

                <div class="flex justify-between">
                    <span class="text-muted-foreground">Duration:</span>
                    <span class="font-medium text-xs">
                        {{ values.start_date }}
                        <span v-if="values.end_date"> to {{ values.end_date }}</span>
                        <span v-else class="text-muted-foreground"> (recurring)</span>
                    </span>
                </div>

                <div class="flex justify-between">
                    <span class="text-muted-foreground">Repeats:</span>
                    <span class="font-medium text-xs">{{ resetText }}</span>
                </div>

                <Separator />

                <Alert class="border-yellow-500/50 bg-yellow-500/10">
                    <AlertCircle class="h-4 w-4 text-yellow-600" />
                    <AlertDescription class="text-xs text-yellow-600">
                        The budgets page warns you from 80% of this budget
                    </AlertDescription>
                </Alert>
            </CardContent>
        </Card>

        <!-- Action Buttons -->
        <div class="flex justify-end space-x-2 pt-4">
            <Button type="button" variant="outline" @click="$emit('cancel')" :disabled="submitting">
                Cancel
            </Button>
            <Button type="submit" :disabled="submitting">
                <Loader2 v-if="submitting" class="mr-2 h-4 w-4 animate-spin" />
                {{ budget ? 'Update' : 'Create' }} Budget
            </Button>
        </div>
    </form>
</template>

<script setup lang="ts">
import { computed, watch, onMounted, ref } from 'vue';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/yup';
import * as yup from 'yup';
import {
    Loader2,
    Tag,
    Utensils,
    Car,
    ShoppingBag,
    Film,
    FileText,
    Heart,
    BookOpen,
    Home,
    User,
    Plane,
    Shield,
    TrendingUp,
    MoreHorizontal,
    Layers,
    Eye,
    AlertCircle,
} from '@lucide/vue';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { FormField } from '@/components/ui/form';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import type { AcceptableValue } from 'reka-ui';
import type { Budget } from '@/services/budget.service';
import { categoryService, type Category } from '@/services/category.service';
import { toDateInput } from '@/utils/date';

const props = defineProps<{
    budget?: Budget | null;
}>();

const emit = defineEmits<{
    submit: [data: any];
    cancel: [];
}>();

const submitting = ref(false);
const categories = ref<Category[]>([]);

type BudgetPeriod = 'daily' | 'weekly' | 'monthly' | 'yearly';

// A new budget starts with the current day, week, month or year, so it lines up
// with the calendar unless another start date is chosen.
const firstDayOf = (period: BudgetPeriod) => {
    const now = new Date();
    const [year, month, day] = [now.getFullYear(), now.getMonth(), now.getDate()];

    return toDateInput({
        daily: now,
        weekly: new Date(year, month, day - ((now.getDay() + 6) % 7)),
        monthly: new Date(year, month, 1),
        yearly: new Date(year, 0, 1),
    }[period]);
};

const formSchema = toTypedSchema(yup.object({
    category_id: yup.string().required('Please select a category'),
    amount: yup.number()
        .transform((value, originalValue) => (String(originalValue).trim() === '' ? undefined : value))
        .typeError('Amount must be a number')
        .positive('Amount must be greater than 0')
        .required('Budget amount is required'),
    period: yup.string().oneOf(['daily', 'weekly', 'monthly', 'yearly'], 'Invalid period').required('Period is required'),
    start_date: yup.string().required('Start date is required'),
    end_date: yup.string().nullable()
        .test('after-start', 'End date must be after the start date', function (value) {
            if (!value) return true;
            const start = this.parent.start_date;
            if (!start) return true;
            return new Date(value) > new Date(start);
        })
        .optional(),
    include_subcategories: yup.boolean().default(false),
    is_active: yup.boolean().default(true),
}));

const defaultValues = {
    category_id: '',
    amount: undefined as number | undefined,
    period: 'monthly' as BudgetPeriod,
    start_date: firstDayOf('monthly'),
    end_date: '',
    include_subcategories: false,
    is_active: true,
};

const { handleSubmit, resetForm, values, setFieldValue } = useForm({
    validationSchema: formSchema,
    initialValues: defaultValues,
});

const expenseCategories = computed(() => {
    return categories.value.filter((cat) => cat.type === 'expense' && !cat.parent_id);
});

const selectedCategory = computed(() => {
    if (!values.category_id) return null;

    // Check parent categories
    const parent = categories.value.find((c) => c.id.toString() === values.category_id);
    if (parent) return parent;

    // Check child categories
    for (const category of categories.value) {
        if (category.children) {
            const child = category.children.find((c) => c.id.toString() === values.category_id);
            if (child) return child;
        }
    }

    return null;
});

const selectedCategoryHasChildren = computed(() => {
    if (!selectedCategory.value) return false;
    // Only show checkbox for parent categories that have children
    return selectedCategory.value.has_children && !selectedCategory.value.parent_id;
});

const subcategoryNames = computed(() => {
    if (!selectedCategory.value || !selectedCategory.value.children) return '';
    return selectedCategory.value.children.map((c) => c.name).join(', ');
});

const subcategoryNamesList = computed(() => {
    if (!selectedCategory.value || !selectedCategory.value.children) return [];
    return selectedCategory.value.children.map((c) => c.name);
});

const subcategoryCount = computed(() => {
    if (!selectedCategory.value || !selectedCategory.value.children) return 0;
    return selectedCategory.value.children.length;
});

const fetchCategories = async () => {
    try {
        const response = await categoryService.getAll({ type: 'expense', active_only: true });
        categories.value = response.categories;
    } catch (error) {
        console.error('Failed to fetch categories', error);
    }
};

const handleCategoryChange = (value: AcceptableValue) => {
    const stringValue = value !== null && value !== undefined ? String(value) : '';
    setFieldValue('category_id', stringValue);

    // If it's a child category or a parent without children, force-disable subcategories.
    const category = categories.value.find((c) => c.id.toString() === stringValue);
    if (!category || !category.has_children || category.parent_id) {
        setFieldValue('include_subcategories', false);
    }
};

const getSelectedCategoryName = () => {
    const category = categories.value.find((c) => c.id.toString() === values.category_id);
    if (category) return category.name;

    for (const parent of categories.value) {
        if (parent.children) {
            const child = parent.children.find((c) => c.id.toString() === values.category_id);
            if (child) return child.name;
        }
    }

    return 'Not selected';
};

const formatNumber = (num: number) => {
    return new Intl.NumberFormat('en-IN').format(num);
};

const formatPeriod = (period: string | undefined) => {
    if (!period) return '';
    return period.charAt(0).toUpperCase() + period.slice(1);
};

const getCategoryIcon = (icon: string) => {
    const icons: Record<string, any> = {
        tag: Tag,
        utensils: Utensils,
        car: Car,
        'shopping-bag': ShoppingBag,
        film: Film,
        'file-text': FileText,
        heart: Heart,
        'book-open': BookOpen,
        home: Home,
        user: User,
        plane: Plane,
        shield: Shield,
        'trending-up': TrendingUp,
        'more-horizontal': MoreHorizontal,
    };
    return icons[icon] || Tag;
};

watch(
    () => props.budget,
    (budget) => {
        if (budget) {
            resetForm({
                values: {
                    category_id: budget.category_id.toString(),
                    amount: budget.amount,
                    period: budget.period,
                    start_date: budget.start_date,
                    end_date: budget.end_date || '',
                    include_subcategories: budget.include_subcategories || false,
                    is_active: budget.is_active,
                },
            });
            return;
        }

        resetForm({ values: defaultValues });
    },
    { immediate: true }
);

// Follow the period until the user picks a start date of their own.
watch(
    () => values.period,
    (period, previous) => {
        if (!props.budget && period && previous && values.start_date === firstDayOf(previous)) {
            setFieldValue('start_date', firstDayOf(period));
        }
    }
);

const resetText = computed(() => {
    const start = values.start_date ? new Date(`${values.start_date}T00:00:00`) : null;
    if (!start || values.end_date) return 'Runs once, then ends';

    const weekday = start.toLocaleDateString('en-IN', { weekday: 'long' });
    const dayAndMonth = start.toLocaleDateString('en-IN', { day: 'numeric', month: 'long' });

    return {
        daily: 'Starts again every day',
        weekly: `Starts again every ${weekday}`,
        monthly: `Starts again every month on day ${start.getDate()}`,
        yearly: `Starts again every year on ${dayAndMonth}`,
    }[(values.period || 'monthly') as BudgetPeriod];
});

const onSubmit = handleSubmit(async (formValues) => {
    if (submitting.value) return;

    submitting.value = true;
    try {
        const data: any = {
            category_id: parseInt(formValues.category_id as string),
            amount: formValues.amount,
            period: formValues.period,
            start_date: formValues.start_date,
            end_date: formValues.end_date || null,
            include_subcategories: Boolean(formValues.include_subcategories),
        };

        if (props.budget) {
            data.is_active = formValues.is_active;
        }

        emit('submit', data);
    } finally {
        submitting.value = false;
    }
});

onMounted(() => {
    fetchCategories();
});
</script>
