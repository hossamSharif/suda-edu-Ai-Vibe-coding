'use client';

import React from 'react';
import { Icon } from '@/components/ui/Icon';

interface PaymentMethodCardProps {
  id: string;
  name: string;
  description: string;
  icon: string;
  selected: boolean;
  onSelect: (id: string) => void;
  disabled?: boolean;
}

export function PaymentMethodCard({
  id,
  name,
  description,
  icon,
  selected,
  onSelect,
  disabled = false
}: PaymentMethodCardProps) {
  return (
    <div
      className={`
        relative border-2 rounded-lg p-4 cursor-pointer transition-all duration-200
        ${selected 
          ? 'border-blue-500 bg-blue-50' 
          : 'border-gray-200 hover:border-gray-300 bg-white'
        }
        ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
      `}
      onClick={() => !disabled && onSelect(id)}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className={`
            w-12 h-12 rounded-lg flex items-center justify-center
            ${selected ? 'bg-blue-100' : 'bg-gray-100'}
          `}>
            <Icon 
              name={icon} 
              className={`w-6 h-6 ${selected ? 'text-blue-600' : 'text-gray-600'}`} 
            />
          </div>
          <div>
            <h3 className={`font-medium ${selected ? 'text-blue-900' : 'text-gray-900'}`}>
              {name}
            </h3>
            <p className={`text-sm ${selected ? 'text-blue-700' : 'text-gray-600'}`}>
              {description}
            </p>
          </div>
        </div>
        
        <div className={`
          w-5 h-5 rounded-full border-2 flex items-center justify-center
          ${selected 
            ? 'border-blue-500 bg-blue-500' 
            : 'border-gray-300 bg-white'
          }
        `}>
          {selected && <Icon name="check" className="w-3 h-3 text-white" />}
        </div>
      </div>
      
      {/* Special badges for different payment methods */}
      {id === 'stripe' && (
        <div className="mt-3 flex items-center gap-2">
          <div className="flex items-center gap-1">
            <Icon name="credit-card" className="w-4 h-4 text-gray-500" />
            <span className="text-xs text-gray-600">Visa, Mastercard, Mada</span>
          </div>
          <div className="flex items-center gap-1">
            <Icon name="shield-check" className="w-4 h-4 text-green-500" />
            <span className="text-xs text-gray-600">آمن 100%</span>
          </div>
        </div>
      )}
      
      {id === 'bank_transfer' && (
        <div className="mt-3">
          <div className="bg-yellow-50 border border-yellow-200 rounded-md p-2">
            <p className="text-xs text-yellow-800">
              قد يستغرق التحقق من الدفع 1-2 يوم عمل
            </p>
          </div>
        </div>
      )}
      
      {id === 'cash' && (
        <div className="mt-3">
          <div className="bg-orange-50 border border-orange-200 rounded-md p-2">
            <p className="text-xs text-orange-800">
              متاح في مراكز الدفع المعتمدة
            </p>
          </div>
        </div>
      )}
      
      {id === 'free' && (
        <div className="mt-3">
          <div className="bg-green-50 border border-green-200 rounded-md p-2">
            <p className="text-xs text-green-800">
              ابدأ التعلم فوراً بدون دفع
            </p>
          </div>
        </div>
      )}
    </div>
  );
}