import Icon from './Icon';

const STYLES = {
    error: 'bg-red-50 border-red-200 text-red-800',
    info: 'bg-blue-50 border-blue-200 text-blue-900',
    darkError: 'bg-red-950 border-red-800 text-red-100',
};

/** A message about a problem or a wait, with an optional action beside it. */
export default function Notice({ type = 'error', children, action }) {
    return (
        <div role={type === 'info' ? 'status' : 'alert'} className={`flex flex-wrap items-center gap-3 rounded-lg border px-4 py-3 text-sm ${STYLES[type]}`}>
            {type !== 'info' && <Icon name="warning" />}
            <p className="flex-1 min-w-48">{children}</p>
            {action}
        </div>
    );
}
