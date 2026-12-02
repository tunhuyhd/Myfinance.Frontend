'use client';

import * as Primitive from '@radix-ui/react-select';
import { Children, isValidElement, ReactNode, Ref, useRef, useState } from 'react';
import { Check, ChevronDown, ChevronUp } from 'lucide-react';

type Props = {
  value: string; onValueChange: (value: string) => void; children: ReactNode;
  'aria-label': string; 'aria-invalid'?: boolean; 'aria-describedby'?: string;
  disabled?: boolean; name?: string; onBlur?: () => void; ref?: Ref<HTMLButtonElement>;
  className?: string; compact?: boolean; triggerIcon?: ReactNode;
};
const EMPTY = '__select_empty__';

/** Styled listbox with Radix keyboard navigation, typeahead and collision handling. */
export function Select({ value, onValueChange, children, disabled, name, onBlur, ref, className = '', compact = false, triggerIcon, ...aria }: Props) {
  const trigger = useRef<HTMLButtonElement | null>(null);
  const [container, setContainer] = useState<HTMLElement | undefined>();
  const options = Children.toArray(children).flatMap(child => {
    if (!isValidElement<{ value?: string | number; disabled?: boolean; children?: ReactNode }>(child) || child.type !== 'option') return [];
    return [{ value: String(child.props.value ?? ''), disabled: child.props.disabled, label: child.props.children }];
  });
  return <Primitive.Root name={name} value={value === '' ? EMPTY : value} disabled={disabled}
    onValueChange={next => onValueChange(next === EMPTY ? '' : next)}
    onOpenChange={open => { if (open) setContainer(trigger.current?.closest('dialog') ?? undefined); }}>
    <Primitive.Trigger {...aria} ref={node => {
      trigger.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    }} onBlur={onBlur} style={compact ? { width: 'auto', minWidth: 176 } : undefined} className={`select-trigger ${className}`}>
      {triggerIcon}
      <span className={triggerIcon ? "sr-only" : "min-w-0 flex-1 truncate text-left"}><Primitive.Value /></span>
      <Primitive.Icon asChild className={triggerIcon ? "hidden" : undefined}><ChevronDown aria-hidden="true" className="select-chevron h-4 w-4 shrink-0" /></Primitive.Icon>
    </Primitive.Trigger>
    <Primitive.Portal container={container}>
      <Primitive.Content className="select-content" position="popper" sideOffset={8} collisionPadding={12} align="start"
        onEscapeKeyDown={event => event.stopPropagation()}>
        <Primitive.ScrollUpButton className="select-scroll"><ChevronUp className="h-4 w-4" /></Primitive.ScrollUpButton>
        <Primitive.Viewport className="p-1.5">
          {options.map(option => <Primitive.Item key={option.value || EMPTY} value={option.value || EMPTY} data-value={option.value} disabled={option.disabled} className="select-option">
            <span className="min-w-0 flex-1"><Primitive.ItemText>{option.label}</Primitive.ItemText></span>
            <Primitive.ItemIndicator><Check className="h-4 w-4" strokeWidth={2.5} /></Primitive.ItemIndicator>
          </Primitive.Item>)}
        </Primitive.Viewport>
        <Primitive.ScrollDownButton className="select-scroll"><ChevronDown className="h-4 w-4" /></Primitive.ScrollDownButton>
      </Primitive.Content>
    </Primitive.Portal>
  </Primitive.Root>;
}
