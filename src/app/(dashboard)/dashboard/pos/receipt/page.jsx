'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Button, Input, Select, ListBox, Card } from "@heroui/react";
import { useRouter } from 'next/navigation';
import { FiArrowLeft, FiUser, FiPercent, FiFileText, FiSearch, FiCheckCircle, FiXCircle, FiLoader } from 'react-icons/fi';
import toast from 'react-hot-toast';
import { useSession } from '@/lib/auth-client';
import { actionCreateOrder } from '@/lib/actions/order';
import { lookupCustomer } from '@/lib/api/customer';
import ReceiptDocument from '@/component/dashboard/pos/ReceiptDocument';

const getVariantAttributes = (item) => {
    const raw =
        Array.isArray(item?.variantAttributes) && item.variantAttributes.length > 0
            ? item.variantAttributes
            : Array.isArray(item?.attributes) ? item.attributes : [];

    return raw.map(attr => ({
        variantName: String(attr?.variantName ?? attr?.attributeType ?? '').trim(),
        variantValue: String(attr?.variantValue ?? attr?.attributeValue ?? '').trim()
    })).filter(a => a.variantName || a.variantValue);
};

const getVariantLabel = (item) =>
    item?.variantLabel ||
    (Array.isArray(item?.variantAttributes) && item.variantAttributes.length > 0
        ? item.variantAttributes.map(a => a?.variantValue ?? a?.attributeValue).filter(Boolean).join(' • ')
        : '');

export default function MoneyReceiptPage() {
    const router = useRouter();
    const { data: session } = useSession();
    const sessionUser = session?.user;

    const [cart, setCart] = useState([]);
    const [loading, setLoading] = useState(false);
    const [generatedOrder, setGeneratedOrder] = useState(null);

    const [lookupQuery, setLookupQuery] = useState('');
    const [lookupState, setLookupState] = useState('idle');
    const [foundCustomer, setFoundCustomer] = useState(null);

    const [customer, setCustomer] = useState({ name: '', phone: '', email: '', address: '' });

    const [discountPercentage, setDiscountPercentage] = useState('0');
    const [vatPercentage, setVatPercentage] = useState('0');
    const [paymentMethod, setPaymentMethod] = useState('Cash');
    const [paymentReference, setPaymentReference] = useState('');
    const [initialPayment, setInitialPayment] = useState('');
    const [note, setNote] = useState('');

    useEffect(() => {
        const saved = sessionStorage.getItem('freshmart_pos_cart');
        if (saved) {
            try {
                const parsed = JSON.parse(saved);
                if (Array.isArray(parsed) && parsed.length > 0) {
                    setCart(parsed);
                    return;
                }
            } catch { }
        }
        router.replace('/dashboard/pos');
    }, [router]);

    const subtotal = Number(cart.reduce((s, i) => s + Number(i.pricePerPiece) * Number(i.quantity), 0).toFixed(2));
    const parsedDiscount = Math.max(0, Number(discountPercentage) || 0);
    const parsedVat = Math.max(0, Number(vatPercentage) || 0);
    const discountAmount = Number(((subtotal * parsedDiscount) / 100).toFixed(2));
    const taxableAmount = Number(Math.max(0, subtotal - discountAmount).toFixed(2));
    const vatAmount = Number(((taxableAmount * parsedVat) / 100).toFixed(2));
    const totalBill = Number((taxableAmount + vatAmount).toFixed(2));
    const parsedInitialPayment = Math.min(Math.max(0, Number(initialPayment) || 0), totalBill);
    const balanceDue = Number((totalBill - parsedInitialPayment).toFixed(2));

    const handleLookup = useCallback(async () => {
        const q = lookupQuery.trim();
        if (!q) return;
        setLookupState('loading');
        try {
            const res = await lookupCustomer(q);
            if (res?.found && res.data) {
                setFoundCustomer(res.data);
                setCustomer({
                    name: res.data.name || '',
                    phone: res.data.phone || '',
                    email: res.data.email || '',
                    address: res.data.address || ''
                });
                setLookupState('found');
            } else {
                setFoundCustomer(null);
                setLookupState('not-found');
            }
        } catch {
            setLookupState('idle');
            toast.error('Customer lookup failed.');
        }
    }, [lookupQuery]);

    const clearCustomer = () => {
        setFoundCustomer(null);
        setLookupQuery('');
        setLookupState('idle');
        setCustomer({ name: '', phone: '', email: '', address: '' });
    };

    const handleGenerateOrder = async (e) => {
        e.preventDefault();
        if (cart.length === 0) return;

        setLoading(true);
        const toastId = toast.loading('Creating order...');

        try {
            const payload = {
                customerId: foundCustomer?._id || null,
                customer,
                items: cart.map(item => ({
                    _id: item._id,
                    productType: item.productType || 'standard',
                    productName: item.productName,
                    variantSku: item.variantSku,
                    variantAttributes: getVariantAttributes(item),
                    variantLabel: getVariantLabel(item),
                    image: (Array.isArray(item.images) && item.images[0]) || '',
                    pricePerPiece: Number(item.pricePerPiece),
                    quantity: Number(item.quantity)
                })),
                discountPercentage: parsedDiscount,
                vatPercentage: parsedVat,
                initialPayment: parsedInitialPayment,
                paymentMethod,
                paymentReference,
                note
            };

            const res = await actionCreateOrder(payload);

            if (res?.success) {
                toast.success('Order created!', { id: toastId });
                sessionStorage.removeItem('freshmart_pos_cart');
                setGeneratedOrder(res.data);
            } else {
                toast.error(res?.message || 'Failed to create order.', { id: toastId });
            }
        } catch (err) {
            toast.error(err.message || 'An unexpected error occurred.', { id: toastId });
        } finally {
            setLoading(false);
        }
    };

    const handleNewSale = () => {
        setCart([]);
        setGeneratedOrder(null);
        sessionStorage.removeItem('freshmart_pos_cart');
        router.push('/dashboard/pos?newSale=1');
    };

    if (generatedOrder) {
        return (
            <div className="py-4">
                <ReceiptDocument order={generatedOrder} onNewSale={handleNewSale} />
            </div>
        );
    }

    return (
        <div className="max-w-5xl mx-auto space-y-5 pb-12">
            <div className="flex flex-col gap-2">
                <button type="button" onClick={() => router.back()} className="inline-flex items-center gap-2 text-sm font-medium text-emerald-700 hover:text-emerald-800 w-fit">
                    <FiArrowLeft size={16} /> Back to POS Cart
                </button>
                <div className="bg-white border border-emerald-100 p-5 rounded-2xl shadow-sm">
                    <h1 className="text-xl font-bold text-gray-900">Finalise Order & Payment</h1>
                    <p className="text-sm text-gray-500">Look up customer, set payment amount, and confirm the order.</p>
                </div>
            </div>

            <form onSubmit={handleGenerateOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                <div className="lg:col-span-7 space-y-5">

                    <Card className="p-5 border border-emerald-100 rounded-2xl bg-white space-y-4">
                        <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
                            <FiUser className="text-emerald-600" size={17} />
                            <h2 className="font-bold text-gray-900 text-sm">Customer</h2>
                            <span className="text-xs text-gray-400">(Optional)</span>
                            {(lookupState === 'found' || lookupState === 'not-found') && (
                                <button type="button" onClick={clearCustomer} className="ml-auto text-xs text-gray-400 hover:text-gray-600 flex items-center gap-1">
                                    <FiXCircle size={13} /> Clear
                                </button>
                            )}
                        </div>

                        <div className="flex gap-2">
                            <Input
                                placeholder="Search by phone or email..."
                                value={lookupQuery}
                                onChange={e => setLookupQuery(e.target.value)}
                                onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), handleLookup())}
                                variant="bordered"
                                size="sm"
                                className="flex-1"
                            />
                            <Button
                                type="button"
                                size="sm"
                                onPress={handleLookup}
                                isLoading={lookupState === 'loading'}
                                className="bg-emerald-600 text-white font-semibold shrink-0"
                            >
                                <FiSearch size={14} /> Find
                            </Button>
                        </div>

                        {lookupState === 'found' && (
                            <div className="flex items-center gap-2 px-3 py-2 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800">
                                <FiCheckCircle size={14} className="shrink-0" />
                                <span>Existing customer found — <strong>{foundCustomer?.name}</strong> · {foundCustomer?.totalOrders} order{foundCustomer?.totalOrders !== 1 ? 's' : ''} · ৳{Number(foundCustomer?.totalSpent || 0).toLocaleString()} total spent</span>
                            </div>
                        )}
                        {lookupState === 'not-found' && (
                            <div className="flex items-center gap-2 px-3 py-2 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800">
                                <FiXCircle size={14} className="shrink-0" />
                                New customer — fill in details below to register.
                            </div>
                        )}

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <div className="space-y-1">
                                <label className="text-xs font-semibold text-gray-700">Name</label>
                                <Input size="sm" placeholder="Customer name" value={customer.name} onChange={e => setCustomer({ ...customer, name: e.target.value })} variant="bordered" />
                            </div>
                            <div className="space-y-1">
                                <label className="text-xs font-semibold text-gray-700">Phone</label>
                                <Input size="sm" placeholder="+8801700000000" value={customer.phone} onChange={e => setCustomer({ ...customer, phone: e.target.value })} variant="bordered" />
                            </div>
                            <div className="space-y-1">
                                <label className="text-xs font-semibold text-gray-700">Email</label>
                                <Input size="sm" type="email" placeholder="customer@example.com" value={customer.email} onChange={e => setCustomer({ ...customer, email: e.target.value })} variant="bordered" />
                            </div>
                            <div className="space-y-1">
                                <label className="text-xs font-semibold text-gray-700">Address</label>
                                <Input size="sm" placeholder="Area, City" value={customer.address} onChange={e => setCustomer({ ...customer, address: e.target.value })} variant="bordered" />
                            </div>
                        </div>
                    </Card>

                    <Card className="p-5 border border-emerald-100 rounded-2xl bg-white space-y-4">
                        <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
                            <FiPercent className="text-emerald-600" size={17} />
                            <h2 className="font-bold text-gray-900 text-sm">Adjustments & Payment</h2>
                        </div>

                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                            <div className="space-y-1">
                                <label className="text-xs font-semibold text-gray-700">Discount (%)</label>
                                <Input size="sm" type="number" min="0" max="100" placeholder="0" value={discountPercentage} onChange={e => setDiscountPercentage(e.target.value)} variant="bordered" />
                            </div>
                            <div className="space-y-1">
                                <label className="text-xs font-semibold text-gray-700">VAT (%)</label>
                                <Input size="sm" type="number" min="0" max="100" placeholder="0" value={vatPercentage} onChange={e => setVatPercentage(e.target.value)} variant="bordered" />
                            </div>
                            <div className="space-y-1 md:col-span-2">
                                <label className="text-xs font-semibold text-gray-700">Payment Method</label>
                                <Select selectedKey={paymentMethod} onSelectionChange={k => setPaymentMethod(k || 'Cash')} variant="bordered" size="sm">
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
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <div className="space-y-1">
                                <label className="text-xs font-semibold text-gray-700">
                                    Amount Paid Now <span className="text-gray-400 font-normal">(leave blank = unpaid, partial OK)</span>
                                </label>
                                <Input
                                    size="sm"
                                    type="number"
                                    min="0"
                                    max={totalBill}
                                    step="0.01"
                                    placeholder={`Max ৳${totalBill.toFixed(2)}`}
                                    value={initialPayment}
                                    onChange={e => setInitialPayment(e.target.value)}
                                    variant="bordered"
                                />
                                {initialPayment !== '' && parsedInitialPayment < totalBill && (
                                    <p className="text-xs text-amber-600">Partial — ৳{balanceDue.toFixed(2)} will remain outstanding.</p>
                                )}
                            </div>
                            <div className="space-y-1">
                                <label className="text-xs font-semibold text-gray-700">Reference / TxnID <span className="text-gray-400 font-normal">(optional)</span></label>
                                <Input size="sm" placeholder="e.g. bKash transaction ID" value={paymentReference} onChange={e => setPaymentReference(e.target.value)} variant="bordered" />
                            </div>
                        </div>

                        <div className="space-y-1">
                            <label className="text-xs font-semibold text-gray-700">Note <span className="text-gray-400 font-normal">(optional)</span></label>
                            <Input size="sm" placeholder="Any remarks..." value={note} onChange={e => setNote(e.target.value)} variant="bordered" />
                        </div>
                    </Card>
                </div>

                <div className="lg:col-span-5">
                    <Card className="p-5 border border-emerald-100 rounded-2xl bg-white shadow-xl shadow-emerald-950/5 space-y-4 sticky top-20">
                        <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
                            <FiFileText className="text-emerald-600" size={17} />
                            <h2 className="font-bold text-gray-900 text-sm">Order Summary</h2>
                        </div>

                        <div className="divide-y divide-gray-100 max-h-56 overflow-y-auto pr-1">
                            {cart.map(item => (
                                <div key={item.variantSku} className="py-2 flex items-center justify-between text-sm gap-3">
                                    <div className="min-w-0">
                                        <p className="font-semibold text-gray-900 truncate">{item.productName}</p>
                                        <p className="text-xs text-gray-500">{item.quantity} × ৳{Number(item.pricePerPiece).toLocaleString()}</p>
                                    </div>
                                    <span className="font-bold text-gray-900 shrink-0">
                                        ৳{(Number(item.pricePerPiece) * Number(item.quantity)).toLocaleString()}
                                    </span>
                                </div>
                            ))}
                        </div>

                        <div className="border-t border-gray-200 pt-3 space-y-1.5 text-sm">
                            <div className="flex justify-between text-gray-600">
                                <span>Subtotal</span>
                                <span className="font-semibold">৳{subtotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                            </div>
                            {parsedDiscount > 0 && (
                                <div className="flex justify-between text-emerald-700">
                                    <span>Discount ({parsedDiscount}%)</span>
                                    <span>- ৳{discountAmount.toFixed(2)}</span>
                                </div>
                            )}
                            {parsedVat > 0 && (
                                <div className="flex justify-between text-gray-600">
                                    <span>VAT ({parsedVat}%)</span>
                                    <span>+ ৳{vatAmount.toFixed(2)}</span>
                                </div>
                            )}
                            <div className="flex justify-between text-lg font-extrabold text-gray-900 pt-2 border-t border-gray-200">
                                <span>Total Bill</span>
                                <span className="text-emerald-700">৳{totalBill.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                            </div>
                            {parsedInitialPayment > 0 && (
                                <>
                                    <div className="flex justify-between text-sm text-emerald-600">
                                        <span>Paid Now</span>
                                        <span className="font-bold">- ৳{parsedInitialPayment.toFixed(2)}</span>
                                    </div>
                                    <div className={`flex justify-between text-sm font-bold ${balanceDue > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>
                                        <span>Balance Due</span>
                                        <span>৳{balanceDue.toFixed(2)}</span>
                                    </div>
                                </>
                            )}
                        </div>

                        <Button
                            type="submit"
                            isLoading={loading}
                            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-5 text-sm shadow-lg shadow-emerald-600/20"
                        >
                            Confirm & Create Order
                        </Button>
                    </Card>
                </div>
            </form>
        </div>
    );
}
