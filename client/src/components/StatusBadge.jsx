import React from 'react';
import {
  Clock,
  CheckCircle2,
  Truck,
  PackageCheck,
  XCircle,
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  CreditCard,
} from 'lucide-react';

export default function StatusBadge({ type = 'order', status }) {
  if (type === 'order') {
    switch (status) {
      case 'pending':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-bold bg-turmeric-light text-soil border border-turmeric-dark">
            <Clock className="w-3.5 h-3.5 text-soil" />
            Pending Confirmation
          </span>
        );
      case 'confirmed':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-bold bg-kraft-light text-soil border border-soil">
            <CheckCircle2 className="w-3.5 h-3.5 text-paddy" />
            Order Confirmed
          </span>
        );
      case 'in_transit':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-bold bg-turmeric text-soil border border-soil shadow-sm">
            <Truck className="w-3.5 h-3.5 text-soil" />
            In Transit (Farm Gate)
          </span>
        );
      case 'delivered':
        return (
          <span className="stamp-paddy text-xs">
            <PackageCheck className="w-3.5 h-3.5 text-paddy" />
            Delivered Successfully
          </span>
        );
      case 'cancelled':
        return (
          <span className="stamp-chilli text-xs">
            <XCircle className="w-3.5 h-3.5 text-chilli" />
            Cancelled
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-bold bg-kraft text-soil border border-soil">
            {status}
          </span>
        );
    }
  }

  if (type === 'kyc') {
    return status ? (
      <span className="stamp-paddy text-xs">
        <ShieldCheck className="w-3.5 h-3.5 text-paddy" />
        Verified Farmer
      </span>
    ) : (
      <span className="stamp-chilli text-xs">
        <ShieldAlert className="w-3.5 h-3.5 text-chilli" />
        Pending KYC
      </span>
    );
  }

  if (type === 'flag') {
    return status ? (
      <span className="stamp-chilli text-xs" title="Price is >30% below district APMC benchmark">
        <AlertTriangle className="w-3.5 h-3.5 text-chilli" />
        Distress Sale Floor Alert
      </span>
    ) : null;
  }

  if (type === 'payment') {
    return status === 'paid' ? (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-bold bg-paddy-light text-paddy border border-paddy">
        <CreditCard className="w-3.5 h-3.5 text-paddy" />
        Payment Settled (Direct)
      </span>
    ) : (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-bold bg-turmeric-light text-soil border border-turmeric-dark">
        <Clock className="w-3.5 h-3.5 text-soil" />
        Payment Pending
      </span>
    );
  }

  return null;
}
