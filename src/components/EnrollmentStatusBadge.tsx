import { useState, useEffect } from 'react';
import { getEnrollmentStatuses, type EnrollmentStatus } from '../lib/supabaseService';

interface Props {
  statusId?: string | null;
  statusName?: string;
  statusColor?: string;
  showLabel?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

// Cache de status para não buscar repetidamente
let cachedStatuses: EnrollmentStatus[] | null = null;

export default function EnrollmentStatusBadge({ 
  statusId, 
  statusName, 
  statusColor, 
  showLabel = true,
  size = 'md',
  className = '' 
}: Props) {
  const [status, setStatus] = useState<EnrollmentStatus | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Se já temos nome e cor, não precisa buscar
    if (statusName && statusColor) {
      setStatus({ 
        id: statusId || '', 
        name: statusName, 
        color: statusColor,
        is_system: false,
        order_index: 0,
        requires_reason: false,
        requires_target_turma: false
      });
      return;
    }

    // Se não tem statusId, não tem o que buscar
    if (!statusId) {
      setStatus(null);
      return;
    }

    const loadStatus = async () => {
      setLoading(true);
      try {
        // Usar cache ou buscar
        if (!cachedStatuses) {
          cachedStatuses = await getEnrollmentStatuses();
        }
        const found = cachedStatuses.find(s => s.id === statusId);
        setStatus(found || null);
      } catch (e) {
        console.error('Erro ao carregar status:', e);
      } finally {
        setLoading(false);
      }
    };

    loadStatus();
  }, [statusId, statusName, statusColor]);

  if (loading) {
    return (
      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs bg-gray-100 text-gray-500 ${className}`}>
        ...
      </span>
    );
  }

  if (!status) {
    return (
      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs bg-gray-100 text-gray-500 ${className}`}>
        Sem status
      </span>
    );
  }

  const sizeClasses = {
    sm: 'px-1.5 py-0.5 text-[10px]',
    md: 'px-2 py-0.5 text-xs',
    lg: 'px-3 py-1 text-sm'
  };

  // Calcular se o texto deve ser claro ou escuro baseado na cor de fundo
  const getTextColor = (bgColor: string): string => {
    // Remove # se existir
    const hex = bgColor.replace('#', '');
    const r = parseInt(hex.substr(0, 2), 16);
    const g = parseInt(hex.substr(2, 2), 16);
    const b = parseInt(hex.substr(4, 2), 16);
    // Calcular luminância
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return luminance > 0.5 ? '#1F2937' : '#FFFFFF';
  };

  const bgColor = status.color || '#6B7280';
  const textColor = getTextColor(bgColor);

  return (
    <span 
      className={`inline-flex items-center font-medium rounded-full whitespace-nowrap ${sizeClasses[size]} ${className}`}
      style={{ backgroundColor: bgColor, color: textColor }}
    >
      {showLabel && status.name}
    </span>
  );
}

// Função para invalidar cache quando status são alterados
export function invalidateStatusCache() {
  cachedStatuses = null;
}
