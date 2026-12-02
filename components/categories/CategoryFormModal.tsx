'use client';

import { errorMessage } from '@/lib/error-message';
import { Modal } from '@/components/ui/Modal';

import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { categoryService, CreateCategoryRequest, UpdateCategoryRequest } from '@/services/categories.service';
import { toast } from 'sonner';
import { Loader2, X, Check } from 'lucide-react';
import { useEffect } from 'react';
import { CATEGORY_COLORS, CATEGORY_ICONS, getCategoryIcon } from '@/constants/categories';

const categorySchema = z.object({
  name: z.string().min(1, 'Vui lòng nhập tên danh mục'),
  type: z.number(), // 1 = Income, 2 = Expense
  icon: z.string().min(1, 'Vui lòng chọn biểu tượng'),
  color: z.string().min(1, 'Vui lòng chọn màu sắc'),
});

type FormValues = z.infer<typeof categorySchema>;

interface CategoryFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  type: number; // The default type for new categories (1 or 2)
  editingCategory?: {
    id: string;
    name: string;
    type: number;
    icon: string;
    color: string;
  } | null;
}

export function CategoryFormModal({ isOpen, onClose, type, editingCategory }: CategoryFormModalProps) {
  const queryClient = useQueryClient();
  const isEditing = !!editingCategory;

  const {
    register,
    handleSubmit,
    formState: { errors, isDirty },
    reset,
    setValue,
    control,
  } = useForm<FormValues>({
    resolver: zodResolver(categorySchema),
    defaultValues: {
      name: '',
      type,
      icon: 'help-circle',
      color: CATEGORY_COLORS[0],
    },
  });

  const selectedIcon = useWatch({ control, name: 'icon' });
  const selectedColor = useWatch({ control, name: 'color' });

  useEffect(() => {
    if (isOpen) {
      if (editingCategory) {
        reset({
          name: editingCategory.name,
          type: editingCategory.type,
          icon: editingCategory.icon,
          color: editingCategory.color,
        });
      } else {
        reset({
          name: '',
          type,
          icon: 'wallet',
          color: CATEGORY_COLORS[0],
        });
      }
    }
  }, [isOpen, editingCategory, type, reset]);

  const mutation = useMutation({
    mutationFn: (data: CreateCategoryRequest | UpdateCategoryRequest) => {
      if (isEditing) {
        return categoryService.updateCategory(editingCategory.id, data as UpdateCategoryRequest);
      }
      return categoryService.createCategory(data as CreateCategoryRequest);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      toast.success(isEditing ? 'Cập nhật danh mục thành công!' : 'Thêm danh mục thành công!');
      onClose();
    },
    onError: (error: unknown) => {
      toast.error(errorMessage(error, 'Có lỗi xảy ra!'));
    },
  });

  const onSubmit = (data: FormValues) => {
    mutation.mutate(data);
  };

  function requestClose() {
    if (!mutation.isPending && (!isDirty || window.confirm('Bạn có thay đổi chưa lưu. Đóng và bỏ các thay đổi này?'))) onClose();
  }

  if (!isOpen) return null;

  return (
    <Modal title="Danh mục" onClose={requestClose} busy={mutation.isPending}>
      <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200 border border-slate-200">
        <div className="flex items-center justify-between p-6 border-b border-slate-100">
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            {isEditing ? 'Sửa Danh mục' : 'Thêm Danh mục'}
          </h2>
          <button
            onClick={requestClose} disabled={mutation.isPending} aria-label="Đóng biểu mẫu"
            className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-6">
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1.5">
              Tên danh mục
            </label>
            <input
              aria-label="Tên" {...register('name')}
              type="text"
              placeholder="VD: Ăn uống, Lương..."
              className={`w-full px-4 py-3 rounded-xl border bg-slate-50 focus:bg-white ${
                errors.name ? 'border-red-300 focus:ring-red-500' : 'border-slate-200 focus:border-slate-900 focus:ring-slate-900'
              } focus:outline-none focus:ring-2 focus:ring-opacity-20 transition-all font-medium`}
            />
            {errors.name && (
              <p className="mt-1 text-sm text-red-500 font-medium">{errors.name.message}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-bold text-slate-700 mb-3">
              Màu sắc
            </label>
            <div className="flex flex-wrap gap-3">
              {CATEGORY_COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setValue('color', color, { shouldDirty: true })}
                  className={`w-8 h-8 rounded-full flex items-center justify-center transition-transform hover:scale-110 ${
                    selectedColor === color ? 'ring-2 ring-offset-2 ring-gray-900 scale-110' : ''
                  }`}
                  style={{ backgroundColor: color }}
                >
                  {selectedColor === color && <Check className="w-4 h-4 text-[var(--on-brand)]" />}
                </button>
              ))}
            </div>
            {errors.color && (
              <p className="mt-1 text-sm text-red-500">{errors.color.message}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-bold text-slate-700 mb-3">
              Biểu tượng (Icon)
            </label>
            <div className="grid grid-cols-6 sm:grid-cols-8 gap-3 h-48 overflow-y-auto p-1">
              {Object.keys(CATEGORY_ICONS).filter(k => k !== 'help-circle').map((iconName) => {
                const Icon = getCategoryIcon(iconName);
                const isSelected = selectedIcon === iconName;
                return (
                  <button
                    key={iconName}
                    type="button"
                    onClick={() => setValue('icon', iconName, { shouldDirty: true })}
                    className={`aspect-square flex items-center justify-center rounded-xl transition-all ${
                      isSelected
                        ? 'bg-gray-900 text-[var(--on-brand)] shadow-md'
                        : 'bg-gray-50 text-gray-500 hover:bg-gray-100'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </button>
                );
              })}
            </div>
            {errors.icon && (
              <p className="mt-1 text-sm text-red-500">{errors.icon.message}</p>
            )}
          </div>

          <div className="flex justify-end gap-3 pt-5 border-t border-slate-100">
            <button
              type="button"
              onClick={requestClose} disabled={mutation.isPending} aria-label="Đóng biểu mẫu"
              className="px-6 py-3 text-sm font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={mutation.isPending}
              className={`flex items-center px-6 py-3 text-sm font-bold text-[var(--on-brand)] rounded-xl transition-all disabled:opacity-70 bg-indigo-600 hover:bg-indigo-700 shadow-md shadow-slate-900/10 hover:-translate-y-0.5 active:translate-y-0`}
            >
              {mutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              {isEditing ? 'Lưu thay đổi' : 'Thêm mới'}
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
}
