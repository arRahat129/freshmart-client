'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { Button } from '@heroui/react';
import { FiX, FiPrinter } from 'react-icons/fi';
import { getOrderById } from '@/lib/api/order';
import ReceiptDocument from '@/component/dashboard/pos/ReceiptDocument';

export default function ReceiptViewModal({
    isOpen,
    onClose,
    receiptId,
    initialReceipt = null,
    autoPrint = false,
}) {
    const [fetchedOrder, setFetchedOrder] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const targetId = receiptId || initialReceipt?._id || initialReceipt?.orderNumber || initialReceipt?.receiptNumber || '';
    const order = fetchedOrder || initialReceipt;

    const loadOrder = useCallback(async () => {
        if (!targetId) return;
        setError('');
        setLoading(true);
        try {
            const res = await getOrderById(targetId);
            if (res?.success && res?.data) {
                setFetchedOrder(res.data);
            } else if (!initialReceipt) {
                setError(res?.message || 'Unable to load order details.');
            }
        } catch (err) {
            if (!initialReceipt) {
                setError(err?.message || 'Unable to load order details.');
            }
        } finally {
            setLoading(false);
        }
    }, [targetId, initialReceipt]);

    useEffect(() => {
        if (!isOpen) return;
        loadOrder();
    }, [isOpen, loadOrder]);

    useEffect(() => {
        if (!isOpen || !autoPrint || !order || loading) return;
        const timer = setTimeout(() => window.print(), 300);
        return () => clearTimeout(timer);
    }, [isOpen, autoPrint, order, loading]);

    if (!isOpen) return null;

    const handleClose = () => {
        setFetchedOrder(null);
        setError('');
        setLoading(false);
        onClose();
    };

    const handlePaymentAdded = (updatedOrder) => {
        setFetchedOrder(updatedOrder);
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 overflow-y-auto">
            <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl border border-emerald-100 relative my-auto space-y-4">
                <div className="flex items-center justify-between border-b border-gray-100 pb-3 print:hidden">
                    <div>
                        <h2 className="text-lg font-bold text-gray-900">
                            Order {order?.orderNumber ? `#${order.orderNumber}` : order?.receiptNumber ? `#${order.receiptNumber}` : ''}
                        </h2>
                        {order?.paymentStatus && order.paymentStatus !== 'paid' && (
                            <p className="text-xs font-semibold text-amber-600 mt-0.5">
                                Balance Due: ৳{Number(order.balanceDue || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                            </p>
                        )}
                    </div>
                    <div className="flex items-center gap-2">
                        {order && (
                            <Button
                                size="sm"
                                variant="bordered"
                                onPress={() => window.print()}
                                className="border-emerald-300 text-emerald-800 font-semibold text-xs"
                            >
                                <FiPrinter size={13} className="mr-1" /> Print
                            </Button>
                        )}
                        <button
                            type="button"
                            onClick={handleClose}
                            className="text-gray-400 hover:text-gray-600 p-1.5 rounded-lg transition-colors"
                            aria-label="Close modal"
                        >
                            <FiX size={20} />
                        </button>
                    </div>
                </div>

                {loading && !order ? (
                    <div className="py-12 text-center text-sm text-gray-500 animate-pulse">Loading order details...</div>
                ) : error ? (
                    <div className="py-10 text-center text-sm text-red-600 font-medium">{error}</div>
                ) : order ? (
                    <ReceiptDocument
                        order={order}
                        onNewSale={handleClose}
                        showActions={false}
                        onPaymentAdded={handlePaymentAdded}
                    />
                ) : (
                    <div className="py-10 text-center text-sm text-gray-500">No order data available.</div>
                )}
            </div>
        </div>
    );
}
