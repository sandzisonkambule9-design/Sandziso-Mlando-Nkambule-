import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { createRoot } from 'react-dom/client';
import { GoogleGenAI } from '@google/genai';

// Simple debounce function
function debounce<T extends (...args: any[]) => any>(func: T, delay: number) {
  let timeout: ReturnType<typeof setTimeout>;
  return function (this: ThisParameterType<T>, ...args: Parameters<T>) {
    clearTimeout(timeout);
    timeout = setTimeout(() => func.apply(this, args), delay);
  };
}

const defaultMarkdown = `# Markdown Live Preview

Welcome to your new Markdown editor! This is a quality-of-life improvement to help you write and preview your markdown content seamlessly.

## Features

- **Live Preview**: See your rendered HTML as you type.
- **Gemini Powered**: Uses the Gemini API to convert Markdown to HTML.
- **Responsive Design**: Works on both desktop and mobile.

### How to use it:

1.  Type your Markdown in the editor on the left.
2.  The HTML preview will appear on the right.

\`\`\`javascript
// Example code block
function greet(name) {
  return \`Hello, \${name}!\`;
}
\`\`\`

> Enjoy this simple and powerful tool!
`;

const App = () => {
    const [markdown, setMarkdown] = useState(defaultMarkdown);
    const [html, setHtml] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    
    const ai = useMemo(() => new GoogleGenAI({ apiKey: process.env.API_KEY }), []);

    const convertMarkdownToHtml = async (md: string) => {
        if (!md.trim()) {
            setHtml('');
            setError('');
            setLoading(false);
            return;
        }
        setLoading(true);
        setError('');
        try {
            const response = await ai.models.generateContent({
                model: 'gemini-2.5-flash',
                contents: `Convert the following Markdown to HTML. Do not wrap the output in a markdown code block (e.g. \`\`\`html). Provide only the raw HTML output that can be directly rendered.\n\n${md}`,
            });
            
            setHtml(response.text);

        } catch (e) {
            console.error(e);
            const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred.';
            setError(`Failed to convert Markdown. Please check your API key and network connection. Error: ${errorMessage}`);
        } finally {
            setLoading(false);
        }
    };

    // eslint-disable-next-line react-hooks/exhaustive-deps
    const debouncedConvert = useCallback(debounce(convertMarkdownToHtml, 500), [ai]);

    useEffect(() => {
        debouncedConvert(markdown);
    }, [markdown, debouncedConvert]);
    
    // Initial conversion on load
    useEffect(() => {
        convertMarkdownToHtml(markdown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
        <>
            <header>
                <h1>Markdown Live Preview</h1>
            </header>
            <main className="container" aria-label="Markdown editor and preview">
                <section className="pane" aria-labelledby="editor-heading">
                     <h2 id="editor-heading" className="sr-only">Markdown Editor</h2>
                    <textarea
                        id="editor"
                        value={markdown}
                        onChange={(e) => setMarkdown(e.target.value)}
                        aria-label="Markdown input"
                        placeholder="Type your markdown here..."
                    />
                </section>
                <section id="preview-wrapper" className="pane" aria-labelledby="preview-heading">
                    <h2 id="preview-heading" className="sr-only">HTML Preview</h2>
                    {loading && (
                         <div className="loading-overlay" aria-live="polite">
                           <div className="spinner" role="status">
                                <span className="sr-only">Loading...</span>
                           </div>
                         </div>
                    )}
                    {error && <p role="alert" style={{ color: 'red', padding: '0 15px' }}>{error}</p>}
                    <div id="preview" dangerouslySetInnerHTML={{ __html: html }} />
                </section>
            </main>
            <style>{`
                .sr-only {
                    position: absolute;
                    width: 1px;
                    height: 1px;
                    padding: 0;
                    margin: -1px;
                    overflow: hidden;
                    clip: rect(0, 0, 0, 0);
                    white-space: nowrap;
                    border-width: 0;
                }
            `}</style>
        </>
    );
};

const container = document.getElementById('root');
if (container) {
    const root = createRoot(container);
    root.render(<App />);
} else {
    console.error('Root element not found');
}
