export function createNavigationButton(React, {resolveLink, subscribe, getRevision, navigateToOperation}) {
    return function NavigationButton({rel, href, link, className}) {
        const [, setRevision] = React.useState(getRevision);
        const [navigating, setNavigating] = React.useState(false);
        const [error, setError] = React.useState(null);
        React.useEffect(() => {
            const unsubscribe = subscribe(() => setRevision(getRevision()));
            setRevision(getRevision());
            return unsubscribe;
        }, []);
        const result = resolveLink(rel, link);
        const operation = result.operation;
        const messages = {
            loading: 'Loading OpenAPI definitions…',
            ambiguous: `Multiple operations found for rel: ${rel}`,
            error: `Unable to load OpenAPI definitions: ${result.definitions?.join(', ')}`,
            'not-found': `No operation found for rel: ${rel}`,
        };
        const label = error ?? (navigating ? 'Opening operation…' : operation
            ? `Navigate to ${operation.method} ${operation.pathTemplate}${operation.definition ? ` (${operation.definition.name})` : ''}`
            : messages[result.status]);

        return React.createElement(React.Fragment, null,
            React.createElement('button', {
                type: 'button', title: label, 'aria-label': label,
                disabled: !operation || navigating, className,
                onClick: async (event) => {
                    event.preventDefault();
                    event.stopPropagation();
                    if (!operation || navigating) return;
                    setError(null);
                    setNavigating(true);
                    try {
                        await navigateToOperation(operation, href);
                    } catch (failure) {
                        setError(failure.message);
                    } finally {
                        setNavigating(false);
                    }
                },
            }, '→'),
            error ? React.createElement('span', {role: 'alert'}, error) : null);
    };
}
