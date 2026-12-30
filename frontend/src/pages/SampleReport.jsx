import { Link } from 'react-router-dom';
import Notice from '../components/Notice';
import ReportView from '../components/ReportView';
import sample from '../data/sampleReport.json';

/** Shows what a report looks like without an account or a server. */
export default function SampleReport() {
    return (
        <main className="min-h-dvh bg-white px-4 py-8 text-slate-800 sm:px-6 sm:py-10">
            <div className="mx-auto max-w-4xl space-y-10">
                <Notice type="info" action={<Link to="/" className="btn-primary">Try your own interview</Link>}>
                    This is a sample. The answers and grades were written by hand to show what a report looks like.
                </Notice>
                <div>
                    <h1 className="text-3xl font-bold text-slate-900">{sample.topic}</h1>
                    <p className="mt-1 text-slate-600">{sample.level} level, {sample.minutes} minutes</p>
                </div>
                <ReportView evaluation={sample.evaluation} />
            </div>
        </main>
    );
}
