'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Button, Input, Select, ListBox } from "@heroui/react";
import { FiPrinter, FiCheckCircle, FiPlusCircle, FiClock, FiDollarSign } from 'react-icons/fi';
import toast from 'react-hot-toast';
import { actionAddPayment } from '@/lib/actions/order';

export const RECEIPT_PRINT_EVENT = 'freshmart:print-receipt';

const fmt = (n) => Number(n || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const getVariantText = (item) =>
    item?.variantLabel ||
    (Array.isArray(item?.variantAttributes) && item.variantAttributes.length > 0
        ? item.variantAttributes.map(a => a?.variantValue ?? a?.attributeValue).filter(Boolean).join(' • ')
        : '');

const STATUS_CONFIG = {
    paid: { label: 'PAID', color: 'text-emerald-700 bg-emerald-50 border-emerald-200' },
    partial: { label: 'PARTIAL PAYMENT', color: 'text-amber-700 bg-amber-50 border-amber-200' },
    unpaid: { label: 'UNPAID', color: 'text-rose-700 bg-rose-50 border-rose-200' },
};

function AddPaymentSection({ order, onPaymentAdded }) {
    const [amount, setAmount] = useState('');
    const [method, setMethod] = useState('Cash');
    const [reference, setReference] = useState('');
    const [loading, setLoading] = useState(false);

    const maxPayable = Number((order.balanceDue || 0).toFixed(2));

    const handleSubmit = async (e) => {
        e.preventDefault();
        const payAmount = Number(amount);
        if (!payAmount || payAmount <= 0) {
            toast.error('Enter a valid payment amount.');
            return;
        }
        if (payAmount > maxPayable) {
            toast.error(`Amount cannot exceed balance due of ৳${fmt(maxPayable)}.`);
            return;
        }

        setLoading(true);
        const toastId = toast.loading('Recording payment...');
        try {
            const orderId = String(order._id || order.id);
            const res = await actionAddPayment(orderId, {
                amount: payAmount,
                method,
                reference: reference.trim(),
                note: `Installment payment via ${method}`
            });
            if (res?.success) {
                toast.success(
                    res.data?.paymentStatus === 'paid'
                        ? 'Order fully paid!'
                        : `৳${fmt(payAmount)} recorded. ৳${fmt(res.data?.balanceDue)} still due.`,
                    { id: toastId }
                );
                setAmount('');
                setReference('');
                if (onPaymentAdded) onPaymentAdded(res.data);
            } else {
                toast.error(res?.message || 'Failed to record payment.', { id: toastId });
            }
        } catch (err) {
            toast.error(err.message || 'An error occurred.', { id: toastId });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="border border-amber-200 bg-amber-50/60 rounded-xl p-4 space-y-3 print:hidden">
            <div className="flex items-center gap-2">
                <FiDollarSign size={15} className="text-amber-600 shrink-0" />
                <p className="text-sm font-bold text-amber-800">Record Installment Payment</p>
                <span className="ml-auto text-xs font-semibold text-amber-700">
                    Balance Due: ৳{fmt(maxPayable)}
                </span>
            </div>

            <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-4 gap-2 items-end">
                <div className="sm:col-span-1 space-y-1">
                    <label className="text-xs font-semibold text-gray-700">Amount (৳)</label>
                    <Input
                        size="sm"
                        type="number"
                        min="1"
                        max={maxPayable}
                        step="0.01"
                        placeholder={`Max ${fmt(maxPayable)}`}
                        value={amount}
                        onChange={e => setAmount(e.target.value)}
                        variant="bordered"
                        required
                    />
                </div>
                <div className="sm:col-span-1 space-y-1">
                    <label className="text-xs font-semibold text-gray-700">Method</label>
                    <Select
                        size="sm"
                        selectedKey={method}
                        onSelectionChange={k => setMethod(k || 'Cash')}
                        variant="bordered"
                    >
                        <Select.Trigger><Select.Value /><Select.Indicator /></Select.Trigger>
                        <Select.Popover>
                            <ListBox>
                                {['Cash', 'Card', 'bKash', 'Nagad'].map(m => (
                                    <ListBox.Item key={m} id={m} textValue={m}>{m}<ListBox.ItemIndicator /></ListBox.Item>
                                ))}
                            </ListBox>
                        </Select.Popover>
                    </Select>
                </div>
                <div className="sm:col-span-1 space-y-1">
                    <label className="text-xs font-semibold text-gray-700">Reference <span className="font-normal text-gray-400">(opt.)</span></label>
                    <Input
                        size="sm"
                        placeholder="TxnID / note"
                        value={reference}
                        onChange={e => setReference(e.target.value)}
                        variant="bordered"
                    />
                </div>
                <Button
                    type="submit"
                    size="sm"
                    isLoading={loading}
                    className="bg-amber-600 hover:bg-amber-700 text-white font-semibold h-9"
                >
                    Record
                </Button>
            </form>
        </div>
    );
}

function ReceiptSheet({ order, isPortalCopy = false }) {
    const items = Array.isArray(order.items) ? order.items : [];
    const payments = Array.isArray(order.payments) ? order.payments : [];
    const customer = order.customerSnapshot || order.customer || {};
    const statusCfg = STATUS_CONFIG[order.paymentStatus] || STATUS_CONFIG.unpaid;

    return (
        <div
            id={isPortalCopy ? 'printable-receipt-portal-sheet' : 'printable-receipt'}
            className="bg-white border border-gray-200 rounded-2xl p-7 shadow-xl space-y-5 text-gray-800"
        >
            <div className="text-center border-b border-dashed border-gray-300 pb-4 space-y-1">
                <h1 className="text-xl font-extrabold tracking-tight text-gray-900">FRESHMART</h1>
                <p className="text-sm font-semibold text-emerald-700">{order.branchName || 'Branch Store'}</p>
                {order.branchAddress && <p className="text-xs text-gray-500">{order.branchAddress}{order.branchCity ? `, ${order.branchCity}` : ''}</p>}
                {order.branchPhones?.length > 0 && <p className="text-xs text-gray-500">Tel: {order.branchPhones.join(', ')}</p>}
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs border-b border-dashed border-gray-300 pb-4">
                <div className="space-y-1">
                    <p><span className="text-gray-400">Order No:</span> <span className="font-mono font-bold">{order.orderNumber}</span></p>
                    <p><span className="text-gray-400">Date:</span> {new Date(order.createdAt).toLocaleString()}</p>
                    <p><span className="text-gray-400">Cashier:</span> <span className="font-semibold">{order.cashierName}</span></p>
                </div>
                <div className="space-y-1 text-right">
                    <p>
                        <span className={`inline-block px-2 py-0.5 rounded-full text-[11px] font-bold border ${statusCfg.color}`}>
                            {statusCfg.label}
                        </span>
                    </p>
                    {customer.name && <p><span className="text-gray-400">Customer:</span> <span className="font-semibold">{customer.name}</span></p>}
                    {customer.phone && <p><span className="text-gray-400">Phone:</span> {customer.phone}</p>}
                    {customer.email && <p><span className="text-gray-400">Email:</span> {customer.email}</p>}
                    {customer.address && <p><span className="text-gray-400">Address:</span> {customer.address}</p>}
                </div>
            </div>

            <table className="w-full text-left text-xs">
                <thead>
                    <tr className="border-b border-gray-200 text-gray-500 uppercase">
                        <th className="py-2">Product & Variant</th>
                        <th className="py-2 text-right">Price</th>
                        <th className="py-2 text-center">Qty</th>
                        <th className="py-2 text-right">Total</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                    {items.map((item, idx) => {
                        const variantText = getVariantText(item);
                        return (
                            <tr key={`${item.variantSku || idx}-${idx}`}>
                                <td className="py-2.5 pr-2">
                                    <p className="font-bold text-gray-900">{item.productName}</p>
                                    <p className="text-[11px] text-gray-500">{item.variantSku}{variantText ? ` (${variantText})` : ''}</p>
                                </td>
                                <td className="py-2.5 text-right whitespace-nowrap">৳{fmt(item.unitPrice)}</td>
                                <td className="py-2.5 text-center font-semibold">{item.quantity}</td>
                                <td className="py-2.5 text-right font-bold text-gray-900 whitespace-nowrap">৳{fmt(item.lineTotal)}</td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>

            <div className="border-t border-dashed border-gray-300 pt-4 space-y-1.5 text-sm">
                <div className="flex justify-between text-gray-600">
                    <span>Subtotal</span><span className="font-semibold">৳{fmt(order.subtotal)}</span>
                </div>
                {Number(order.discountPercentage) > 0 && (
                    <div className="flex justify-between text-emerald-700">
                        <span>Discount ({order.discountPercentage}%)</span>
                        <span>- ৳{fmt(order.discountAmount)}</span>
                    </div>
                )}
                {Number(order.vatPercentage) > 0 && (
                    <div className="flex justify-between text-gray-600">
                        <span>VAT ({order.vatPercentage}%)</span>
                        <span>+ ৳{fmt(order.vatAmount)}</span>
                    </div>
                )}
                <div className="flex justify-between text-base font-extrabold text-gray-900 pt-2 border-t border-gray-200">
                    <span>Total Bill</span><span>৳{fmt(order.totalBill)}</span>
                </div>
                <div className="flex justify-between text-sm text-emerald-700">
                    <span>Amount Paid</span><span className="font-bold">৳{fmt(order.amountPaid)}</span>
                </div>
                {Number(order.balanceDue) > 0 && (
                    <div className="flex justify-between text-sm font-bold text-amber-600">
                        <span>Balance Due</span><span>৳{fmt(order.balanceDue)}</span>
                    </div>
                )}
            </div>

            {payments.length > 0 && (
                <div className="border-t border-dashed border-gray-300 pt-3 space-y-1.5">
                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Payment History ({payments.length})</p>
                    {payments.map((p, idx) => (
                        <div key={idx} className="flex justify-between text-xs text-gray-600">
                            <span>
                                #{idx + 1} · {p.method}{p.reference ? ` (${p.reference})` : ''} · {new Date(p.createdAt).toLocaleDateString()}
                                {p.note && p.note !== `Installment payment via ${p.method}` ? ` · ${p.note}` : ''}
                            </span>
                            <span className="font-semibold text-emerald-700">৳{fmt(p.amount)}</span>
                        </div>
                    ))}
                </div>
            )}

            {order.note && (
                <div className="text-xs text-gray-500 bg-gray-50 p-3 rounded-lg">
                    <span className="font-semibold">Note:</span> {order.note}
                </div>
            )}

            <div className="text-center text-[11px] text-gray-400 pt-3 border-t border-dashed border-gray-200">
                Thank you for shopping at FreshMart!
            </div>
        </div>
    );
}

export default function ReceiptDocument({ order, onNewSale, showActions = true, onPaymentAdded }) {
    const [printNonce, setPrintNonce] = useState(0);

    const handlePrint = useCallback(() => {
        if (typeof window === 'undefined' || typeof document === 'undefined') return;
        let container = document.getElementById('freshmart-print-portal');
        if (!container) {
            container = document.createElement('div');
            container.id = 'freshmart-print-portal';
            document.body.appendChild(container);
        }
        setPrintNonce((n) => n + 1);
        document.body.classList.add('pos-printing-receipt');

        const finish = () => {
            document.body.classList.remove('pos-printing-receipt');
            window.removeEventListener('afterprint', finish);
        };
        window.addEventListener('afterprint', finish);

        requestAnimationFrame(() => {
            requestAnimationFrame(() => {
                window.print();
                setTimeout(finish, 800);
            });
        });
    }, []);

    useEffect(() => {
        const onPrintEvent = () => handlePrint();
        window.addEventListener(RECEIPT_PRINT_EVENT, onPrintEvent);
        return () => {
            window.removeEventListener(RECEIPT_PRINT_EVENT, onPrintEvent);
            document.body.classList.remove('pos-printing-receipt');
            const existing = document.getElementById('freshmart-print-portal');
            if (existing?.parentNode) existing.parentNode.removeChild(existing);
        };
    }, [handlePrint]);

    if (!order) return null;

    const statusCfg = STATUS_CONFIG[order.paymentStatus] || STATUS_CONFIG.unpaid;
    const isDue = order.paymentStatus === 'partial' || order.paymentStatus === 'unpaid';
    const portalTarget =
        typeof document !== 'undefined' && printNonce > 0
            ? document.getElementById('freshmart-print-portal')
            : null;

    return (
        <div className="max-w-2xl mx-auto space-y-5">
            <style>{`
                #freshmart-print-portal {
                    display: none;
                }
                @media print {
                    @page {
                        margin: 8mm;
                    }
                    html,
                    body {
                        height: auto !important;
                        min-height: 0 !important;
                        overflow: visible !important;
                        margin: 0 !important;
                        padding: 0 !important;
                        background: #ffffff !important;
                    }
                    body.pos-printing-receipt > :not(#freshmart-print-portal) {
                        display: none !important;
                    }
                    body.pos-printing-receipt #freshmart-print-portal {
                        display: block !important;
                        position: static !important;
                        width: 100% !important;
                        height: auto !important;
                        overflow: visible !important;
                    }
                    body.pos-printing-receipt #printable-receipt-portal-sheet {
                        box-shadow: none !important;
                        border: none !important;
                        border-radius: 0 !important;
                        padding: 0 !important;
                        margin: 0 auto !important;
                        max-width: 100% !important;
                        width: 100% !important;
                        page-break-inside: avoid;
                        break-inside: avoid;
                    }
                }
            `}</style>

            {showActions && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-emerald-50 border border-emerald-200 p-4 rounded-2xl print:hidden">
                    <div className="flex items-center gap-3">
                        {order.paymentStatus === 'paid'
                            ? <FiCheckCircle className="text-emerald-600 shrink-0" size={22} />
                            : <FiClock className="text-amber-500 shrink-0" size={22} />
                        }
                        <div>
                            <h3 className="font-bold text-emerald-900 text-sm">
                                {order.paymentStatus === 'paid'
                                    ? 'Order Paid & Confirmed'
                                    : order.paymentStatus === 'partial'
                                        ? 'Partial Payment — Balance Remaining'
                                        : 'Order Created — Awaiting Payment'}
                            </h3>
                            <p className="text-xs text-emerald-700">Order #{order.orderNumber}</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <Button variant="bordered" onPress={handlePrint} className="bg-white border-emerald-300 text-emerald-800 font-semibold text-sm">
                            <FiPrinter size={15} className="mr-1" /> Print
                        </Button>
                        {onNewSale && (
                            <Button onPress={onNewSale} className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm">
                                <FiPlusCircle size={15} className="mr-1" /> New Sale
                            </Button>
                        )}
                    </div>
                </div>
            )}

            {isDue && (
                <AddPaymentSection order={order} onPaymentAdded={onPaymentAdded} />
            )}

            <ReceiptSheet order={order} />

            {portalTarget && createPortal(<ReceiptSheet key={printNonce} order={order} isPortalCopy />, portalTarget)}
        </div>
    );
}