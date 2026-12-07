'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Button, Input, Card, Chip } from '@heroui/react';
import { FiUsers, FiSearch, FiEye, FiX, FiShoppingBag, FiDollarSign, FiPhone, FiMail, FiMapPin, FiClock, FiArrowLeft } from 'react-icons/fi';
import toast from 'react-hot-toast';
import Link from 'next/link';
import { getAllCustomers, getCustomerById } from '@/lib/api/customer';

const fmt = (n) => Number(n || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fmtDate = (d) => d ? new Date(d).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : '—';

const STATUS_CONFIG = {
    paid:    { label: 'Paid',    cls: 'bg-emerald-100 text-emerald-800' },
    partial: { label: 'Partial', cls: 'bg-amber-100 text-amber-800' },
    unpaid:  { label: 'Unpaid',  cls: 'bg-rose-100 text-rose-800' },
};

function CustomerDetailPanel({ customerId, onClose }) {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!customerId) return;
        setLoading(true);
        getCustomerById(customerId)
            .then(res => setData(res?.success ? res.data : null))
            .catch(() => setData(null))
            .finally(() => setLoading(false));
    }, [customerId]);

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
            <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-emerald-100 relative">
                <div className="sticky top-0 bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between z-10">
                    <h2 className="text-base font-bold text-gray-900">Customer Profile</h2>
                    <button onClick={onClose} className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors">
                        <FiX size={18} />
                    </button>
                </div>

                {loading ? (
                    <div className="py-16 text-center text-sm text-gray-400 animate-pulse">Loading profile...</div>
                ) : !data ? (
                    <div className="py-16 text-center text-sm text-red-500">Failed to load customer data.</div>
                ) : (
                    <div className="p-6 space-y-6">
                        <div className="flex items-start gap-4">
                            <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-lg shrink-0">
                                {data.name?.charAt(0)?.toUpperCase() || '?'}
                            </div>
                            <div className="flex-1 min-w-0">
                                <h3 className="text-lg font-bold text-gray-900">{data.name || 'Unnamed Customer'}</h3>
                                <div className="flex flex-wrap gap-3 mt-1 text-xs text-gray-500">
                                    {data.email && <span className="flex items-center gap-1"><FiMail size={12} />{data.email}</span>}
                                    {data.phone && <span className="flex items-center gap-1"><FiPhone size={12} />{data.phone}</span>}
                                    {data.address && <span className="flex items-center gap-1"><FiMapPin size={12} />{data.address}</span>}
                                </div>
                            </div>
                        </div>

                        <div className="grid grid-cols-3 gap-3">
                            <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-3 text-center">
                                <p className="text-xs text-gray-500 mb-0.5">Total Orders</p>
                                <p className="text-2xl font-extrabold text-emerald-700">{data.totalOrders || 0}</p>
                            </div>
                            <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-3 text-center">
                                <p className="text-xs text-gray-500 mb-0.5">Total Spent</p>
                                <p className="text-lg font-extrabold text-emerald-700">৳{fmt(data.totalSpent)}</p>
                            </div>
                            <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-3 text-center">
                                <p className="text-xs text-gray-500 mb-0.5">Member Since</p>
                                <p className="text-sm font-bold text-emerald-700">{fmtDate(data.createdAt)}</p>
                            </div>
                        </div>

                        <div>
                            <h4 className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-3">Order History</h4>
                            {!Array.isArray(data.orders) || data.orders.length === 0 ? (
                                <p className="text-sm text-gray-400 text-center py-6 bg-gray-50 rounded-xl">No orders found.</p>
                            ) : (
                                <div className="space-y-2">
                                    {data.orders.map(order => {
                                        const sc = STATUS_CONFIG[order.paymentStatus] || STATUS_CONFIG.unpaid;
                                        return (
                                            <div key={order._id} className="flex items-center justify-between p-3 rounded-xl border border-gray-200 bg-white text-sm">
                                                <div className="min-w-0">
                                                    <p className="font-mono font-bold text-emerald-700 text-xs">{order.orderNumber}</p>
                                                    <p className="text-xs text-gray-500 flex items-center gap-1 mt-0.5">
                                                        <FiClock size={11} />{fmtDate(order.createdAt)}
                                                        <span className="mx-1">·</span>
                                                        {order.branchName || 'Branch'}
                                                    </p>
                                                </div>
                                                <div className="flex items-center gap-3 shrink-0">
                                                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${sc.cls}`}>{sc.label}</span>
                                                    <div className="text-right">
                                                        <p className="font-bold text-gray-900 text-xs">৳{fmt(order.totalBill)}</p>
                                                        {order.balanceDue > 0 && (
                                                            <p className="text-[10px] text-amber-600">Due: ৳{fmt(order.balanceDue)}</p>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

export default function CustomersPage() {
    const [customers, setCustomers] = useState([]);
    const [pagination, setPagination] = useState({ total: 0, totalPages: 1, currentPage: 1 });
    const [loading, setLoading] = useState(true);
    const [searchInput, setSearchInput] = useState('');
    const [search, setSearch] = useState('');
    const [sortBy, setSortBy] = useState('createdAt');
    const [order, setOrder] = useState('desc');
    const [selectedId, setSelectedId] = useState(null);

    const fetchCustomers = useCallback(async (page = 1) => {
        setLoading(true);
        try {
            const res = await getAllCustomers({ search, page, limit: 20, sortBy, order });
            if (res?.success) {
                setCustomers(res.data || []);
                setPagination(res.pagination || { total: 0, totalPages: 1, currentPage: page });
            } else {
                toast.error('Failed to load customers.');
            }
        } catch {
            toast.error('Failed to load customers.');
        } finally {
            setLoading(false);
        }
    }, [search, sortBy, order]);

    useEffect(() => {
        fetchCustomers(1);
    }, [fetchCustomers]);

    const handleSearch = () => setSearch(searchInput.trim());

    return (
        <div className="max-w-6xl mx-auto space-y-5 pb-12 px-1">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-emerald-100 p-5 rounded-2xl shadow-sm">
                <div className="space-y-1">
                    <Link href="/dashboard" className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 hover:text-emerald-800 mb-1">
                        <FiArrowLeft size={13} /> Back to Dashboard
                    </Link>
                    <div className="flex items-center gap-2">
                        <div className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600"><FiUsers size={16} /></div>
                        <h1 className="text-xl font-bold text-gray-900 tracking-tight">Customers</h1>
                    </div>
                    <p className="text-sm text-gray-500">View customer purchase history and lifetime value.</p>
                </div>
                <div className="flex items-center gap-2 text-sm bg-emerald-50 border border-emerald-100 px-4 py-2 rounded-xl">
                    <FiUsers size={14} className="text-emerald-600" />
                    <span className="font-bold text-emerald-700">{pagination.total}</span>
                    <span className="text-gray-500">total customers</span>
                </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 bg-white border border-gray-200 p-4 rounded-xl shadow-sm">
                <div className="flex gap-2 flex-1 items-center">
                    <Input
                        placeholder="Search by name, phone, or email..."
                        value={searchInput}
                        onChange={e => setSearchInput(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && handleSearch()}
                        size="sm"
                        variant="bordered"
                        className="flex-1"
                    />
                    <FiSearch size={14} className="text-gray-400" /> <Button size="sm" onPress={handleSearch} className="bg-emerald-600 text-white font-semibold shrink-0">Search</Button>
                </div>
                <div className="flex gap-2">
                    <select
                        value={sortBy}
                        onChange={e => setSortBy(e.target.value)}
                        className="h-9 px-3 text-sm bg-gray-50 border border-gray-200 rounded-lg text-gray-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    >
                        <option value="createdAt">Sort: Newest</option>
                        <option value="totalSpent">Sort: Top Spenders</option>
                        <option value="totalOrders">Sort: Most Orders</option>
                        <option value="name">Sort: Name A–Z</option>
                    </select>
                    <select
                        value={order}
                        onChange={e => setOrder(e.target.value)}
                        className="h-9 px-3 text-sm bg-gray-50 border border-gray-200 rounded-lg text-gray-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    >
                        <option value="desc">↓ Desc</option>
                        <option value="asc">↑ Asc</option>
                    </select>
                </div>
            </div>

            {loading ? (
                <div className="py-16 text-center text-sm text-gray-400 animate-pulse">Loading customers...</div>
            ) : customers.length === 0 ? (
                <div className="py-16 text-center bg-white border border-gray-100 rounded-2xl shadow-sm space-y-2">
                    <FiUsers size={32} className="mx-auto text-gray-300" />
                    <p className="font-semibold text-gray-700">No customers found</p>
                    <p className="text-xs text-gray-400">Customers are created automatically when orders are placed with contact details.</p>
                </div>
            ) : (
                <>
                    <Card className="border border-gray-200 rounded-2xl overflow-hidden bg-white shadow-sm">
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm text-left">
                                <thead className="bg-gray-50 border-b border-gray-200 text-xs font-bold uppercase tracking-wider text-gray-500">
                                    <tr>
                                        <th className="py-3 px-4">Customer</th>
                                        <th className="py-3 px-4">Contact</th>
                                        <th className="py-3 px-4 text-center">Orders</th>
                                        <th className="py-3 px-4 text-right">Total Spent</th>
                                        <th className="py-3 px-4 text-right">Avg. Order</th>
                                        <th className="py-3 px-4 text-right">Since</th>
                                        <th className="py-3 px-4 text-right"></th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {customers.map(c => {
                                        const avg = c.totalOrders > 0 ? c.totalSpent / c.totalOrders : 0;
                                        return (
                                            <tr key={c._id} className="hover:bg-emerald-50/30 transition-colors">
                                                <td className="py-3 px-4">
                                                    <div className="flex items-center gap-3">
                                                        <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-sm shrink-0">
                                                            {c.name?.charAt(0)?.toUpperCase() || '?'}
                                                        </div>
                                                        <div>
                                                            <p className="font-semibold text-gray-900">{c.name || '—'}</p>
                                                            {c.address && <p className="text-xs text-gray-400 truncate max-w-40">{c.address}</p>}
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="py-3 px-4">
                                                    <div className="text-xs text-gray-500 space-y-0.5">
                                                        {c.phone && <p className="flex items-center gap-1"><FiPhone size={11} />{c.phone}</p>}
                                                        {c.email && <p className="flex items-center gap-1 truncate max-w-40"><FiMail size={11} />{c.email}</p>}
                                                    </div>
                                                </td>
                                                <td className="py-3 px-4 text-center">
                                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold">
                                                        <FiShoppingBag size={11} />{c.totalOrders || 0}
                                                    </span>
                                                </td>
                                                <td className="py-3 px-4 text-right font-bold text-gray-900">৳{fmt(c.totalSpent)}</td>
                                                <td className="py-3 px-4 text-right text-gray-500 text-xs">৳{fmt(avg)}</td>
                                                <td className="py-3 px-4 text-right text-xs text-gray-400">{fmtDate(c.createdAt)}</td>
                                                <td className="py-3 px-4 text-right">
                                                    <Button
                                                        isIconOnly size="sm" variant="light"
                                                        className="text-emerald-700 hover:bg-emerald-50"
                                                        onPress={() => setSelectedId(c._id)}
                                                        title="View profile"
                                                    >
                                                        <FiEye size={15} />
                                                    </Button>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </Card>

                    {pagination.totalPages > 1 && (
                        <div className="flex items-center justify-between bg-white border border-gray-200 rounded-xl px-4 py-3 shadow-sm text-sm">
                            <p className="text-gray-500 text-xs">
                                Page {pagination.currentPage} of {pagination.totalPages} · {pagination.total} customers
                            </p>
                            <div className="flex gap-1.5">
                                <Button size="sm" variant="bordered" isDisabled={pagination.currentPage <= 1}
                                    onPress={() => fetchCustomers(pagination.currentPage - 1)}
                                    className="border-gray-200 text-gray-700">
                                    Prev
                                </Button>
                                <Button size="sm" variant="bordered" isDisabled={pagination.currentPage >= pagination.totalPages}
                                    onPress={() => fetchCustomers(pagination.currentPage + 1)}
                                    className="border-gray-200 text-gray-700">
                                    Next
                                </Button>
                            </div>
                        </div>
                    )}
                </>
            )}

            {selectedId && (
                <CustomerDetailPanel customerId={selectedId} onClose={() => setSelectedId(null)} />
            )}
        </div>
    );
}
