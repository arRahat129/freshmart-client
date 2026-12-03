'use client';

import React, { useState, useEffect } from 'react';
import { Button, Input, Card } from '@heroui/react';
import Image from 'next/image';
import {
    FiUser,
    FiEdit3,
    FiPlus,
    FiTrash2,
    FiUpload,
    FiX,
    FiAlertTriangle,
    FiLock,
    FiMail,
    FiPhone,
    FiMapPin,
    FiBriefcase,
    FiCheck,
    FiRotateCcw
} from 'react-icons/fi';
import toast from 'react-hot-toast';
import { useSession } from '@/lib/auth-client';
import { getUserById } from '@/lib/api/user';
import { getAllBranches } from '@/lib/api/branch';
import { uploadImage } from '@/lib/api/upload';
import { actionUpdateMyProfile } from '@/lib/actions/user';

function buildFormFromUser(user) {
    return {
        name: user?.name || '',
        phone: Array.isArray(user?.phone) && user.phone.length
            ? user.phone
            : user?.phone
                ? [user.phone]
                : [''],
        address: user?.address || '',
        image: user?.image || ''
    };
}

export default function MyProfilePage() {
    const { data: session, isPending: sessionLoading } = useSession();
    const sessionUser = session?.user || null;

    const [profileUser, setProfileUser] = useState(null);
    const [branches, setBranches] = useState([]);
    const [loadingProfile, setLoadingProfile] = useState(true);
    const [isEditing, setIsEditing] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    const [imageFile, setImageFile] = useState(null);
    const [imagePreview, setImagePreview] = useState('');

    const [emailStage, setEmailStage] = useState('idle');
    const [emailDraft, setEmailDraft] = useState('');
    const [emailVerifyPassword, setEmailVerifyPassword] = useState('');
    const [confirmedEmail, setConfirmedEmail] = useState('');
    const [confirmedEmailAuthPassword, setConfirmedEmailAuthPassword] = useState('');
    const [showEmailConfirmModal, setShowEmailConfirmModal] = useState(false);

    const [passwordStage, setPasswordStage] = useState('idle');
    const [currentPasswordDraft, setCurrentPasswordDraft] = useState('');
    const [newPasswordDraft, setNewPasswordDraft] = useState('');
    const [confirmedCurrentPassword, setConfirmedCurrentPassword] = useState('');
    const [confirmedNewPassword, setConfirmedNewPassword] = useState('');
    const [showPasswordConfirmModal, setShowPasswordConfirmModal] = useState(false);

    const [showFinalSaveModal, setShowFinalSaveModal] = useState(false);

    const [formData, setFormData] = useState(() => buildFormFromUser(null));

    const resetSecurityStages = (userObj) => {
        setEmailStage('idle');
        setEmailDraft(userObj?.email || '');
        setEmailVerifyPassword('');
        setConfirmedEmail('');
        setConfirmedEmailAuthPassword('');
        setShowEmailConfirmModal(false);

        setPasswordStage('idle');
        setCurrentPasswordDraft('');
        setNewPasswordDraft('');
        setConfirmedCurrentPassword('');
        setConfirmedNewPassword('');
        setShowPasswordConfirmModal(false);

        setShowFinalSaveModal(false);
    };

    useEffect(() => {
        if (sessionLoading) return;

        if (!sessionUser) {
            setLoadingProfile(false);
            return;
        }

        let active = true;

        const loadProfileData = async () => {
            setLoadingProfile(true);
            try {
                const userId = sessionUser.id || sessionUser._id;
                const promises = [getAllBranches()];
                if (userId) {
                    promises.unshift(getUserById(userId));
                }

                const results = await Promise.all(promises);
                const userRes = userId ? results[0] : null;
                const branchRes = userId ? results[1] : results[0];

                const fetchedUser = userRes && (userRes.success || userRes.data)
                    ? (userRes.data || userRes)
                    : null;

                const mergedUser = {
                    ...sessionUser,
                    ...(fetchedUser || {}),
                    name: fetchedUser?.name ?? sessionUser.name ?? '',
                    email: fetchedUser?.email ?? sessionUser.email ?? '',
                    role: fetchedUser?.role ?? sessionUser.role ?? '',
                    employeeId: fetchedUser?.employeeId ?? sessionUser.employeeId ?? ''
                };

                if (!active) return;
                setProfileUser(mergedUser);
                setFormData(buildFormFromUser(mergedUser));
                setImagePreview(mergedUser.image || '');
                resetSecurityStages(mergedUser);

                if (branchRes && (branchRes.success || branchRes.data)) {
                    setBranches(branchRes.data || branchRes || []);
                }
            } catch {
                if (!active) return;
                setProfileUser(sessionUser);
                setFormData(buildFormFromUser(sessionUser));
                setImagePreview(sessionUser.image || '');
                resetSecurityStages(sessionUser);
            } finally {
                if (active) setLoadingProfile(false);
            }
        };

        loadProfileData();

        return () => {
            active = false;
        };
    }, [sessionUser, sessionLoading]);

    const handleOpenEditForm = () => {
        const base = profileUser || sessionUser || {};
        setFormData(buildFormFromUser(base));
        setImageFile(null);
        setImagePreview(base.image || '');
        resetSecurityStages(base);
        setIsEditing(true);
    };

    const handleCancelEdit = () => {
        const base = profileUser || sessionUser || {};
        setFormData(buildFormFromUser(base));
        setImageFile(null);
        setImagePreview(base.image || '');
        resetSecurityStages(base);
        setIsEditing(false);
    };

    const handlePhoneChange = (index, value) => {
        const updated = [...formData.phone];
        updated[index] = value;
        setFormData({ ...formData, phone: updated });
    };

    const addPhoneField = () => {
        setFormData({ ...formData, phone: [...formData.phone, ''] });
    };

    const removePhoneField = (index) => {
        const updated = formData.phone.filter((_, i) => i !== index);
        setFormData({ ...formData, phone: updated.length ? updated : [''] });
    };

    const handleImageChange = (e) => {
        const file = e.target.files?.[0];
        if (file) {
            setImageFile(file);
            setImagePreview(URL.createObjectURL(file));
        }
    };

    const handleStartEmailChange = () => {
        setEmailDraft(confirmedEmail || profileUser?.email || '');
        setEmailVerifyPassword('');
        setEmailStage('editing');
    };

    const handleRequestConfirmEmail = () => {
        const normalized = String(emailDraft || '').trim().toLowerCase();
        const current = String(profileUser?.email || '').trim().toLowerCase();

        if (!normalized) {
            toast.error('Please enter a new email address.');
            return;
        }
        if (normalized === current) {
            toast.error('New email is the same as your current email.');
            return;
        }
        if (!emailVerifyPassword.trim()) {
            toast.error('Please enter your current password to confirm your email change.');
            return;
        }
        setShowEmailConfirmModal(true);
    };

    const handleConfirmEmailModal = () => {
        const normalized = String(emailDraft || '').trim().toLowerCase();
        setConfirmedEmail(normalized);
        setConfirmedEmailAuthPassword(emailVerifyPassword);
        setEmailVerifyPassword('');
        setEmailStage('locked');
        setShowEmailConfirmModal(false);
        toast.success('Email change confirmed and locked. Click Save Profile to apply.');
    };

    const handleCancelEmailModal = () => {
        setShowEmailConfirmModal(false);
        setEmailDraft(profileUser?.email || '');
        setEmailVerifyPassword('');
        setConfirmedEmail('');
        setConfirmedEmailAuthPassword('');
        setEmailStage('idle');
    };

    const handleUnlockEmail = () => {
        setConfirmedEmail('');
        setConfirmedEmailAuthPassword('');
        setEmailDraft(profileUser?.email || '');
        setEmailVerifyPassword('');
        setEmailStage('idle');
    };

    const handleStartPasswordChange = () => {
        setCurrentPasswordDraft('');
        setNewPasswordDraft('');
        setPasswordStage('editing');
    };

    const handleRequestConfirmPassword = () => {
        if (!currentPasswordDraft.trim()) {
            toast.error('Please enter your current password first.');
            return;
        }
        if (!newPasswordDraft.trim()) {
            toast.error('Please enter a new password.');
            return;
        }
        setShowPasswordConfirmModal(true);
    };

    const handleConfirmPasswordModal = () => {
        setConfirmedCurrentPassword(currentPasswordDraft);
        setConfirmedNewPassword(newPasswordDraft);
        setCurrentPasswordDraft('');
        setNewPasswordDraft('');
        setPasswordStage('locked');
        setShowPasswordConfirmModal(false);
        toast.success('Password change confirmed and locked. Click Save Profile to apply.');
    };

    const handleCancelPasswordModal = () => {
        setShowPasswordConfirmModal(false);
        setCurrentPasswordDraft('');
        setNewPasswordDraft('');
        setConfirmedCurrentPassword('');
        setConfirmedNewPassword('');
        setPasswordStage('idle');
    };

    const handleUnlockPassword = () => {
        setConfirmedCurrentPassword('');
        setConfirmedNewPassword('');
        setCurrentPasswordDraft('');
        setNewPasswordDraft('');
        setPasswordStage('idle');
    };

    const handleMainFormSubmit = (e) => {
        e.preventDefault();

        if (emailStage === 'editing') {
            toast.error('Please confirm or cancel your email change before saving profile.');
            return;
        }
        if (passwordStage === 'editing') {
            toast.error('Please confirm or cancel your password change before saving profile.');
            return;
        }

        setShowFinalSaveModal(true);
    };

    const executeProfileUpdate = async () => {
        setShowFinalSaveModal(false);
        setSubmitting(true);
        const toastId = toast.loading('Saving profile...');

        try {
            let imageUrl = formData.image;
            if (imageFile) {
                const uploadData = new FormData();
                uploadData.append('image', imageFile);
                const uploadRes = await uploadImage(uploadData);
                if (uploadRes && (uploadRes.url || uploadRes.data?.url)) {
                    imageUrl = uploadRes.url || uploadRes.data.url;
                }
            }

            const cleanedPhones = formData.phone.map((p) => p.trim()).filter(Boolean);
            const hasEmailUpdate = emailStage === 'locked' && Boolean(confirmedEmail);
            const hasPasswordUpdate = passwordStage === 'locked' && Boolean(confirmedNewPassword);

            const payload = {
                name: formData.name.trim(),
                email: hasEmailUpdate ? confirmedEmail : (profileUser?.email || ''),
                phone: cleanedPhones,
                address: formData.address,
                image: imageUrl
            };

            if (hasPasswordUpdate) {
                payload.newPassword = confirmedNewPassword;
                payload.currentPassword = confirmedCurrentPassword;
            } else if (hasEmailUpdate) {
                payload.currentPassword = confirmedEmailAuthPassword;
            }

            const res = await actionUpdateMyProfile(payload);

            if (res && res.success !== false) {
                const updatedDoc = res.data || {
                    ...profileUser,
                    ...payload,
                    password: undefined
                };
                setProfileUser(updatedDoc);
                setFormData(buildFormFromUser(updatedDoc));
                setImageFile(null);
                setImagePreview(updatedDoc.image || '');
                resetSecurityStages(updatedDoc);
                setIsEditing(false);
                toast.success('Profile updated successfully!', { id: toastId });
            } else {
                toast.error(res?.message || 'Failed to update profile.', { id: toastId });
            }
        } catch (err) {
            toast.error(err?.message || 'An unexpected error occurred.', { id: toastId });
        } finally {
            setSubmitting(false);
        }
    };

    if (sessionLoading || loadingProfile) {
        return (
            <div className="max-w-4xl mx-auto py-20 text-center text-emerald-800/70 font-medium">
                Loading your profile...
            </div>
        );
    }

    if (!sessionUser) {
        return (
            <div className="max-w-2xl mx-auto py-16">
                <Card className="border border-emerald-200 bg-white rounded-2xl p-8 text-center space-y-3">
                    <h2 className="text-xl font-bold text-gray-900">Sign In Required</h2>
                    <p className="text-sm text-gray-500">Please sign in to view and manage your profile.</p>
                </Card>
            </div>
        );
    }

    const displayUser = profileUser || sessionUser;
    const assignedBranch = branches.find(
        (b) => String(b._id || b.id) === String(displayUser.branchId || '')
    );
    const phoneList = Array.isArray(displayUser.phone)
        ? displayUser.phone.filter(Boolean)
        : displayUser.phone
            ? [displayUser.phone]
            : [];

    const activeEmailDisplay = emailStage === 'locked' && confirmedEmail
        ? confirmedEmail
        : (displayUser.email || '—');

    return (
        <div className="max-w-4xl mx-auto space-y-6 pb-12">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-gradient-to-r from-emerald-900 via-emerald-800 to-teal-800 text-white p-6 rounded-2xl shadow-lg shadow-emerald-950/15">
                <div className="space-y-1">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-300/30 text-emerald-100 text-xs font-semibold">
                        <FiUser size={12} /> My Account
                    </div>
                    <h1 className="text-2xl font-bold tracking-tight">My Profile</h1>
                    <p className="text-sm text-emerald-100/85">
                        View your session profile details and update your personal contact info or credentials.
                    </p>
                </div>

                {!isEditing && (
                    <Button
                        onPress={handleOpenEditForm}
                        className="bg-emerald-400 hover:bg-emerald-300 text-emerald-950 font-semibold shadow-md shrink-0 flex items-center gap-2"
                    >
                        <FiEdit3 size={16} /> Update Profile
                    </Button>
                )}
            </div>

            {!isEditing && (
                <Card className="border border-emerald-200/80 shadow-xl shadow-emerald-950/5 bg-white rounded-2xl">
                    <div className="p-8 space-y-8">
                        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6 pb-6 border-b border-emerald-100">
                            <div className="relative w-24 h-24 rounded-full overflow-hidden border-2 border-emerald-400 bg-emerald-50 shrink-0 flex items-center justify-center">
                                {displayUser.image ? (
                                    <Image
                                        src={displayUser.image}
                                        alt={displayUser.name || 'Profile Avatar'}
                                        fill
                                        sizes="96px"
                                        unoptimized
                                        className="object-cover"
                                    />
                                ) : (
                                    <FiUser size={32} className="text-emerald-600" />
                                )}
                            </div>

                            <div className="space-y-1.5 flex-1">
                                <div className="flex flex-wrap items-center gap-2.5">
                                    <h2 className="text-xl font-bold text-gray-900">
                                        {displayUser.name || 'Unnamed User'}
                                    </h2>
                                    <span className="px-2.5 py-0.5 text-xs font-semibold uppercase rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                                        {displayUser.role || 'user'}
                                    </span>
                                    <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-teal-50 text-teal-800 border border-teal-200">
                                        {displayUser.status || 'Active'}
                                    </span>
                                </div>
                                <p className="text-sm text-gray-600 flex items-center gap-2">
                                    <FiMail className="text-emerald-600 shrink-0" size={14} />
                                    {displayUser.email || '—'}
                                </p>
                                {displayUser.employeeId && (
                                    <p className="text-xs font-medium text-emerald-800/80 flex items-center gap-2">
                                        <FiBriefcase className="text-emerald-600 shrink-0" size={13} />
                                        Employee ID: {displayUser.employeeId}
                                    </p>
                                )}
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
                            <div className="p-4 rounded-xl bg-emerald-50/50 border border-emerald-100 space-y-1">
                                <span className="text-xs font-semibold uppercase tracking-wide text-emerald-800 flex items-center gap-1.5">
                                    <FiBriefcase size={13} /> Assigned Branch (Managed by Higher-Ups)
                                </span>
                                <p className="font-medium text-gray-800">
                                    {assignedBranch
                                        ? `${assignedBranch.name} (${assignedBranch.code})`
                                        : displayUser.branchId
                                            ? String(displayUser.branchId)
                                            : 'Not assigned'}
                                </p>
                            </div>

                            <div className="p-4 rounded-xl bg-emerald-50/50 border border-emerald-100 space-y-1">
                                <span className="text-xs font-semibold uppercase tracking-wide text-emerald-800 flex items-center gap-1.5">
                                    <FiPhone size={13} /> Phone Numbers
                                </span>
                                <p className="font-medium text-gray-800">
                                    {phoneList.length ? phoneList.join(', ') : '—'}
                                </p>
                            </div>

                            <div className="md:col-span-2 p-4 rounded-xl bg-emerald-50/50 border border-emerald-100 space-y-1">
                                <span className="text-xs font-semibold uppercase tracking-wide text-emerald-800 flex items-center gap-1.5">
                                    <FiMapPin size={13} /> Address
                                </span>
                                <p className="font-medium text-gray-800">
                                    {displayUser.address || '—'}
                                </p>
                            </div>
                        </div>

                        <div className="flex justify-end pt-2">
                            <Button
                                onPress={handleOpenEditForm}
                                className="bg-emerald-700 hover:bg-emerald-800 text-white font-semibold px-6 shadow-md shadow-emerald-700/20 flex items-center gap-2"
                            >
                                <FiEdit3 size={15} /> Edit My Profile
                            </Button>
                        </div>
                    </div>
                </Card>
            )}

            {isEditing && (
                <Card className="border border-emerald-200 shadow-xl shadow-emerald-950/5 bg-white rounded-2xl">
                    <div className="p-8">
                        <form onSubmit={handleMainFormSubmit} className="space-y-6">
                            <div className="flex items-center gap-6 pb-6 border-b border-emerald-100">
                                <div className="relative w-24 h-24 rounded-full overflow-hidden border-2 border-emerald-400 bg-emerald-50 shrink-0 flex items-center justify-center">
                                    {imagePreview ? (
                                        <Image
                                            src={imagePreview}
                                            alt="Profile Preview"
                                            fill
                                            sizes="96px"
                                            unoptimized
                                            className="object-cover"
                                        />
                                    ) : (
                                        <span className="text-xs font-medium text-emerald-700 text-center px-1">
                                            No Image
                                        </span>
                                    )}
                                </div>
                                <div className="space-y-2 flex-1">
                                    <label className="text-sm font-semibold text-gray-800 block">
                                        Profile Picture
                                    </label>
                                    <label className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-50 text-emerald-800 rounded-xl font-medium text-sm cursor-pointer hover:bg-emerald-100 transition-colors border border-emerald-300">
                                        <FiUpload size={16} /> Change Image
                                        <input
                                            type="file"
                                            accept="image/*"
                                            onChange={handleImageChange}
                                            className="hidden"
                                        />
                                    </label>
                                    <p className="text-xs text-gray-400">PNG, JPG or WEBP. Max size 5MB.</p>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-1.5">
                                    <label className="text-sm font-semibold text-gray-800 block">
                                        Full Name
                                    </label>
                                    <Input
                                        placeholder="Enter full name"
                                        value={formData.name}
                                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                        required
                                        variant="bordered"
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <label className="text-sm font-semibold text-gray-800 block">
                                        Assigned Branch (Locked)
                                    </label>
                                    <div className="flex items-center px-4 py-2.5 bg-emerald-50/60 border border-emerald-200 rounded-xl text-sm font-medium text-emerald-950">
                                        {assignedBranch
                                            ? `${assignedBranch.name} (${assignedBranch.code})`
                                            : displayUser.branchId
                                                ? String(displayUser.branchId)
                                                : 'Not assigned'}
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-sm font-semibold text-gray-800 block">
                                    Address
                                </label>
                                <Input
                                    className="w-full"
                                    placeholder="Enter address"
                                    value={formData.address}
                                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                                    variant="bordered"
                                />
                            </div>

                            <div className="space-y-3 pt-1">
                                <label className="text-sm font-semibold text-gray-800 block">
                                    Phone Numbers
                                </label>
                                {formData.phone.map((ph, index) => (
                                    <div key={index} className="flex items-center gap-3">
                                        <Input
                                            placeholder="e.g. +8801833333333"
                                            value={ph}
                                            onChange={(e) => handlePhoneChange(index, e.target.value)}
                                            variant="bordered"
                                            className="flex-1"
                                        />
                                        {formData.phone.length > 1 && (
                                            <Button
                                                isIconOnly
                                                color="danger"
                                                variant="light"
                                                onPress={() => removePhoneField(index)}
                                            >
                                                <FiTrash2 size={18} />
                                            </Button>
                                        )}
                                    </div>
                                ))}
                                <Button
                                    size="sm"
                                    variant="flat"
                                    className="bg-emerald-50 text-emerald-800 font-medium mt-1 flex items-center gap-2 border border-emerald-200"
                                    onPress={addPhoneField}
                                >
                                    <FiPlus size={16} /> Add Another Phone
                                </Button>
                            </div>

                            <div className="p-5 rounded-2xl bg-emerald-50/60 border border-emerald-200 space-y-5">
                                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                                    <div>
                                        <div className="flex items-center gap-2 text-emerald-950 font-semibold text-sm">
                                            <FiLock className="text-emerald-700" size={16} />
                                            <span>Email & Password Controls</span>
                                        </div>
                                        <p className="text-xs text-emerald-900/75 mt-0.5">
                                            Current Email: <span className="font-semibold">{activeEmailDisplay}</span>
                                        </p>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2.5">
                                        {emailStage === 'idle' && (
                                            <Button
                                                type="button"
                                                size="sm"
                                                onPress={handleStartEmailChange}
                                                className="bg-emerald-700 hover:bg-emerald-800 text-white font-semibold flex items-center gap-1.5"
                                            >
                                                <FiMail size={14} /> Change Email
                                            </Button>
                                        )}
                                        {passwordStage === 'idle' && (
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="bordered"
                                                onPress={handleStartPasswordChange}
                                                className="border-emerald-300 bg-white text-emerald-900 hover:bg-emerald-100/70 font-semibold flex items-center gap-1.5"
                                            >
                                                <FiLock size={14} /> Change Password
                                            </Button>
                                        )}
                                    </div>
                                </div>

                                {emailStage === 'editing' && (
                                    <div className="p-4 rounded-xl bg-white border border-emerald-300 space-y-4">
                                        <div className="flex items-center justify-between">
                                            <span className="text-xs font-bold uppercase tracking-wide text-emerald-800">
                                                New Email & Password Verification
                                            </span>
                                            <button
                                                type="button"
                                                onClick={handleCancelEmailModal}
                                                className="text-xs text-gray-500 hover:text-gray-700 font-medium"
                                            >
                                                Cancel
                                            </button>
                                        </div>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <div className="space-y-1">
                                                <label className="text-xs font-semibold text-gray-700 block">
                                                    New Email Address
                                                </label>
                                                <Input
                                                    type="email"
                                                    placeholder="Enter new email"
                                                    value={emailDraft}
                                                    onChange={(e) => setEmailDraft(e.target.value)}
                                                    variant="bordered"
                                                />
                                            </div>
                                            <div className="space-y-1">
                                                <label className="text-xs font-semibold text-gray-700 block">
                                                    Current Password (to confirm email)
                                                </label>
                                                <Input
                                                    type="password"
                                                    placeholder="Enter current password"
                                                    value={emailVerifyPassword}
                                                    onChange={(e) => setEmailVerifyPassword(e.target.value)}
                                                    variant="bordered"
                                                />
                                            </div>
                                        </div>
                                        <div className="flex justify-end">
                                            <Button
                                                type="button"
                                                size="sm"
                                                onPress={handleRequestConfirmEmail}
                                                className="bg-emerald-700 hover:bg-emerald-800 text-white font-semibold flex items-center gap-1.5"
                                            >
                                                <FiCheck size={14} /> Confirm Email Change
                                            </Button>
                                        </div>
                                    </div>
                                )}

                                {emailStage === 'locked' && (
                                    <div className="p-4 rounded-xl bg-emerald-100/70 border border-emerald-300 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                                        <div className="space-y-0.5">
                                            <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wide text-emerald-900">
                                                <FiCheck size={13} /> Email Change Confirmed (Locked)
                                            </span>
                                            <p className="text-sm font-semibold text-gray-900">{confirmedEmail}</p>
                                        </div>
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="bordered"
                                            onPress={handleUnlockEmail}
                                            className="border-emerald-400 bg-white text-emerald-900 font-medium flex items-center gap-1.5 shrink-0"
                                        >
                                            <FiRotateCcw size={13} /> Reset Email
                                        </Button>
                                    </div>
                                )}

                                {passwordStage === 'editing' && (
                                    <div className="p-4 rounded-xl bg-white border border-emerald-300 space-y-4">
                                        <div className="flex items-center justify-between">
                                            <span className="text-xs font-bold uppercase tracking-wide text-emerald-800">
                                                Previous & New Password
                                            </span>
                                            <button
                                                type="button"
                                                onClick={handleCancelPasswordModal}
                                                className="text-xs text-gray-500 hover:text-gray-700 font-medium"
                                            >
                                                Cancel
                                            </button>
                                        </div>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <div className="space-y-1">
                                                <label className="text-xs font-semibold text-gray-700 block">
                                                    Current / Previous Password
                                                </label>
                                                <Input
                                                    type="password"
                                                    placeholder="Enter previous password"
                                                    value={currentPasswordDraft}
                                                    onChange={(e) => setCurrentPasswordDraft(e.target.value)}
                                                    variant="bordered"
                                                />
                                            </div>
                                            <div className="space-y-1">
                                                <label className="text-xs font-semibold text-gray-700 block">
                                                    New Password
                                                </label>
                                                <Input
                                                    type="password"
                                                    placeholder="Enter new password"
                                                    value={newPasswordDraft}
                                                    onChange={(e) => setNewPasswordDraft(e.target.value)}
                                                    variant="bordered"
                                                />
                                            </div>
                                        </div>
                                        <div className="flex justify-end">
                                            <Button
                                                type="button"
                                                size="sm"
                                                onPress={handleRequestConfirmPassword}
                                                className="bg-emerald-700 hover:bg-emerald-800 text-white font-semibold flex items-center gap-1.5"
                                            >
                                                <FiCheck size={14} /> Confirm Password Change
                                            </Button>
                                        </div>
                                    </div>
                                )}

                                {passwordStage === 'locked' && (
                                    <div className="p-4 rounded-xl bg-emerald-100/70 border border-emerald-300 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                                        <div className="space-y-0.5">
                                            <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wide text-emerald-900">
                                                <FiCheck size={13} /> Password Change Confirmed (Locked)
                                            </span>
                                            <p className="text-sm font-semibold text-gray-900">
                                                New password set ({'•'.repeat(Math.min(confirmedNewPassword.length, 10))})
                                            </p>
                                        </div>
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="bordered"
                                            onPress={handleUnlockPassword}
                                            className="border-emerald-400 bg-white text-emerald-900 font-medium flex items-center gap-1.5 shrink-0"
                                        >
                                            <FiRotateCcw size={13} /> Reset Password
                                        </Button>
                                    </div>
                                )}
                            </div>

                            <div className="flex items-center justify-end gap-4 pt-6 border-t border-emerald-100">
                                <Button
                                    type="button"
                                    variant="bordered"
                                    onPress={handleCancelEdit}
                                    className="border-emerald-200 text-gray-700 font-medium"
                                >
                                    Cancel
                                </Button>
                                <Button
                                    type="submit"
                                    className="bg-emerald-700 hover:bg-emerald-800 text-white font-semibold shadow-lg shadow-emerald-700/20 px-8"
                                >
                                    Save Profile
                                </Button>
                            </div>
                        </form>
                    </div>
                </Card>
            )}

            {showEmailConfirmModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
                    <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-emerald-200 space-y-6 relative">
                        <button
                            onClick={handleCancelEmailModal}
                            className="absolute right-4 top-4 text-gray-400 hover:text-gray-600 transition-colors"
                        >
                            <FiX size={20} />
                        </button>

                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                                <FiMail size={24} />
                            </div>
                            <div>
                                <h3 className="text-lg font-bold text-gray-900">Confirm Email Change</h3>
                                <p className="text-sm text-gray-600">
                                    Lock new email{' '}
                                    <span className="font-semibold text-emerald-900">
                                        {String(emailDraft || '').trim().toLowerCase()}
                                    </span>{' '}
                                    for profile save?
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center justify-end gap-3 pt-4 border-t border-emerald-100">
                            <Button
                                variant="bordered"
                                onPress={handleCancelEmailModal}
                                className="border-emerald-200 text-gray-700 font-medium"
                            >
                                Cancel
                            </Button>
                            <Button
                                onPress={handleConfirmEmailModal}
                                className="bg-emerald-700 hover:bg-emerald-800 text-white font-semibold shadow-md shadow-emerald-700/20"
                            >
                                Confirm Email
                            </Button>
                        </div>
                    </div>
                </div>
            )}

            {showPasswordConfirmModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
                    <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-emerald-200 space-y-6 relative">
                        <button
                            onClick={handleCancelPasswordModal}
                            className="absolute right-4 top-4 text-gray-400 hover:text-gray-600 transition-colors"
                        >
                            <FiX size={20} />
                        </button>

                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                                <FiLock size={24} />
                            </div>
                            <div>
                                <h3 className="text-lg font-bold text-gray-900">Confirm Password Change</h3>
                                <p className="text-sm text-gray-600">
                                    Lock your new password change for profile save?
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center justify-end gap-3 pt-4 border-t border-emerald-100">
                            <Button
                                variant="bordered"
                                onPress={handleCancelPasswordModal}
                                className="border-emerald-200 text-gray-700 font-medium"
                            >
                                Cancel
                            </Button>
                            <Button
                                onPress={handleConfirmPasswordModal}
                                className="bg-emerald-700 hover:bg-emerald-800 text-white font-semibold shadow-md shadow-emerald-700/20"
                            >
                                Confirm Password
                            </Button>
                        </div>
                    </div>
                </div>
            )}

            {showFinalSaveModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
                    <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-emerald-200 space-y-6 relative">
                        <button
                            onClick={() => setShowFinalSaveModal(false)}
                            className="absolute right-4 top-4 text-gray-400 hover:text-gray-600 transition-colors"
                        >
                            <FiX size={20} />
                        </button>

                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                                <FiAlertTriangle size={24} />
                            </div>
                            <div>
                                <h3 className="text-lg font-bold text-gray-900">Save Profile Updates</h3>
                                <p className="text-sm text-gray-600">
                                    Apply all profile changes for{' '}
                                    <span className="font-semibold text-emerald-900">
                                        {formData.name || displayUser.name}
                                    </span>
                                    ?
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center justify-end gap-3 pt-4 border-t border-emerald-100">
                            <Button
                                variant="bordered"
                                onPress={() => setShowFinalSaveModal(false)}
                                className="border-emerald-200 text-gray-700 font-medium"
                            >
                                Cancel
                            </Button>
                            <Button
                                onPress={executeProfileUpdate}
                                isLoading={submitting}
                                className="bg-emerald-700 hover:bg-emerald-800 text-white font-semibold shadow-md shadow-emerald-700/20"
                            >
                                Yes, Save Profile
                            </Button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}