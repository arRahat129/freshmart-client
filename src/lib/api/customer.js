import { clientFetch } from '../core/client';

export async function lookupCustomer(query) {
    try {
        const params = new URLSearchParams({ q: String(query).trim() });
        return await clientFetch(`/api/customers/lookup?${params.toString()}`);
    } catch (error) {
        console.error('Customer lookup failed:', error);
        return { success: false, found: false, data: null };
    }
}

export async function getAllCustomers({ search = '', page = 1, limit = 20, sortBy = 'createdAt', order = 'desc' } = {}) {
    try {
        const params = new URLSearchParams();
        if (search) params.set('search', search);
        params.set('page', String(page));
        params.set('limit', String(limit));
        params.set('sortBy', sortBy);
        params.set('order', order);
        return await clientFetch(`/api/customers?${params.toString()}`);
    } catch (error) {
        console.error('Failed to fetch customers:', error);
        return { success: false, data: [], pagination: null };
    }
}

export async function getCustomerById(id) {
    try {
        return await clientFetch(`/api/customers/${id}`);
    } catch (error) {
        console.error(`Failed to fetch customer ${id}:`, error);
        return { success: false, data: null };
    }
}
