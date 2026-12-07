import React from 'react';
import { useSelector } from 'react-redux';
import { RootState } from '@/store';
import { EmptyCardDetails } from '../CardDetailsComponents/EmptyCardDetails';
import ExistCardDetails from '../CardDetailsComponents/ExistCardDetails';
import { cardTitleClass } from '@/components/profile/personal-details/shared';
import {
    getSavedCard,
    startAddCard,
    removeSavedCard,
    SavedCard,
} from '@/services/card-service';

const CardDetails = () => {
    // Token comes from the auth slice
    const token = useSelector((state: RootState) => state.auth.token);

    const [card, setCard] = React.useState<SavedCard | null>(null);
    const [loading, setLoading] = React.useState(true);
    const [busy, setBusy] = React.useState(false);
    const [error, setError] = React.useState('');
    
    // State to control the custom confirmation modal
    const [isRemoveModalOpen, setIsRemoveModalOpen] = React.useState(false);

    React.useEffect(() => {
        // Coming back from the gateway with the browser back button restores the
        // page from cache, still in the "busy" state. Reset it when that happens.
        const handlePageShow = (e: PageTransitionEvent) => {
            if (e.persisted) {
                setBusy(false);
            }
        };

        window.addEventListener('pageshow', handlePageShow);
        return () => window.removeEventListener('pageshow', handlePageShow);
    }, []);

    React.useEffect(() => {
        // Not logged in (or the store hasn't loaded the token yet): nothing to fetch
        if (!token) {
            setLoading(false);
            return;
        }

        const load = async () => {
            const params = new URLSearchParams(window.location.search);
            const returning = params.get('card') === 'return';

            try {
                let found = await getSavedCard(token);

                // Back from the gateway checkout: the card may take a moment to appear
                for (let i = 0; returning && !found && i < 6; i++) {
                    await new Promise((r) => setTimeout(r, 2000));
                    found = await getSavedCard(token);
                }

                setCard(found);

                if (returning && !found) {
                    setError(
                        "We couldn't save your card. Please try again and tick 'save card' at checkout."
                    );
                }
            } catch {
                setError('Could not load your card.');
            } finally {
                // Clean ?card=return from the URL so a refresh doesn't poll again
                if (returning) {
                    window.history.replaceState({}, '', window.location.pathname);
                }
                setLoading(false);
            }
        };

        load();
    }, [token]);

    const handleAddCard = async () => {
        if (!token) return;
        setBusy(true);
        setError('');
        try {
            const checkoutUrl = await startAddCard(token);
            window.location.href = checkoutUrl;
        } catch (e: any) {
            setError(e?.response?.data?.message || 'Could not start card setup.');
            setBusy(false);
        }
    };

    // Opens the custom confirmation modal instead of using window.confirm
    const handleRemoveCard = () => {
        if (!token) return;
        setIsRemoveModalOpen(true);
    };

    // Actual removal logic, called when the user clicks "Remove" in the modal
    const confirmRemoveCard = async () => {
        if (!token) return;
        setIsRemoveModalOpen(false);
        setBusy(true);
        setError('');
        try {
            await removeSavedCard(token);
            setCard(null);
        } catch (e: any) {
            setError(e?.response?.data?.message || 'Could not remove card.');
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="w-full bg-white p-4 sm:p-6">
            <div className="w-full flex flex-col">
                <h2 className={`${cardTitleClass} border-b border-[#E4E1F5] pb-4`}>
                    Saved Cards
                </h2>
                {error && (
                    <p className="text-sm text-red-600 mt-3 rounded-xl border border-red-100 bg-red-50 px-4 py-2.5">
                        {error}
                    </p>
                )}
            </div>

            <div>
                {loading ? (
                    <p className="text-center text-[#4B5563] py-12">Loading...</p>
                ) : card ? (
                    <ExistCardDetails
                        card={card}
                        onRemoveCard={handleRemoveCard}
                        removing={busy}
                    />
                ) : (
                    <EmptyCardDetails onAddCard={handleAddCard} busy={busy} />
                )}
            </div>

            {/* Custom Confirmation Modal */}
            {isRemoveModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4">
                    <div className="w-full max-w-[300px] sm:max-w-[420px] rounded-2xl sm:rounded-3xl bg-white px-4 py-6 sm:px-6 sm:py-10 shadow-xl flex flex-col items-center">
                        <h3 className="text-center text-[16px] sm:text-[22px] font-semibold text-[#111827] leading-tight mb-5 sm:mb-8">
                            Are you sure you want to remove<br />this card?
                        </h3>

                        <div className="flex w-full items-center justify-center gap-3 sm:gap-4">
                            <button
                                type="button"
                                onClick={() => setIsRemoveModalOpen(false)}
                                className="w-[110px] sm:w-[140px] rounded-full bg-[#B0B7C3] py-2 sm:py-3 text-[14px] sm:text-[16px] font-medium text-white hover:bg-[#9CA3AF] transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                onClick={confirmRemoveCard}
                                className="w-[110px] sm:w-[140px] rounded-full bg-[#E41F1F] py-2 sm:py-3 text-[14px] sm:text-[16px] font-medium text-white hover:bg-[#C81A1A] transition-colors"
                            >
                                Remove
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default CardDetails;