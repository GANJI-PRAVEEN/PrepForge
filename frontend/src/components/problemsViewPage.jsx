import React, { useEffect, useState } from 'react';
import {TutorBot} from './TutorLauncher.jsx'
import Navbar from './Navbar.jsx'
import { Link, useLocation } from 'react-router-dom';
import { assignUpdateProblemStatusAPI, fetchProblemsAPI, fetchUserSolvedProblems, retrieveTopicsAPI } from '../../api/calls.js';
import { toast } from 'react-toastify';

const StriversproblemsView = () => {
  const location = useLocation();
  const {topicId,topicName,sheetDetails,sheetId} = location?.state;
  const [loading, setLoading] = useState(true);
  const [backendSleepNotice, setBackendSleepNotice] = useState('');

  const [topics, setTopics] = useState(null);
  const topicSelected = topics?.find(t => t.topicId === topicId);
  const [solvedProblems, setSolvedProblems] = useState([]);
  const [problems, setProblems] = useState(null);
  const [difficultyFilter, setDifficultyFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  const user = (() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "null");
    } catch {
      return null;
    }
  })();

  const solvedProblemIdSet = new Set(
    (solvedProblems || []).map((progress) => String(progress.problemId))
  );

  const isProblemSolved = (problem) => {
    const mongoProblemId = String(problem?._id || "");
    const legacyProblemId = String(problem?.problemId || "");

    return (
      solvedProblemIdSet.has(mongoProblemId) ||
      (legacyProblemId && solvedProblemIdSet.has(legacyProblemId))
    );
  };

  const solvedCount = (problems || []).reduce(
    (count, problem) => count + (isProblemSolved(problem) ? 1 : 0),
    0
  );
  const totalProblemsInTopic = problems?.length || 0;

  const normalizeDifficulty = (difficulty) =>
    String(difficulty || '').trim().toLowerCase();

  const getDifficultyTextClass = (difficulty) => {
    const normalizedDifficulty = normalizeDifficulty(difficulty);
    if (normalizedDifficulty === 'easy') return 'text-green-600';
    if (normalizedDifficulty === 'medium') return 'text-yellow-600';
    if (normalizedDifficulty === 'hard') return 'text-red-600';
    return 'text-slate-700';
  };

  const isLikelyBackendSleepError = (error) => {
    const message = String(error?.message || error || '').toLowerCase();
    return (
      message.includes('failed to fetch') ||
      message.includes('network error') ||
      message.includes('networkrequestfailed') ||
      message.includes('fetch failed')
    );
  };

  const showBackendSleepNotice = () => {
    setBackendSleepNotice('The backend may have gone to sleep. Refresh the page after a few seconds and try again.');
  };

  const filteredProblems = (problems || []).filter((problem) => {
    const matchesDifficulty =
      difficultyFilter === 'all' ||
      normalizeDifficulty(problem?.difficulty) === difficultyFilter;

    const normalizedSearchTerm = searchTerm.trim().toLowerCase();
    const matchesSearch =
      !normalizedSearchTerm ||
      String(problem?.problemName || '').toLowerCase().includes(normalizedSearchTerm);

    return matchesDifficulty && matchesSearch;
  });

  useEffect(() => {
    console.log("sheeetDetails ", sheetDetails);
    
    const retrieveSheet = async () => {
      try {
        const res = await retrieveTopicsAPI({sheetId: sheetId});
        if (res.success) {
          setTopics(res.topics);
        } else {
          console.log("error while retrieving sheets ", res.message);
          toast.error(res.message || "Failed to load topics");
        }
      } catch (error) {
        console.error("Error retrieving topics:", error);
        if (isLikelyBackendSleepError(error)) {
          showBackendSleepNotice();
        }
        toast.error("Error retrieving topics");
      }
    };

    const retrieveUserProgress = async () => {
      try {
        console.log("userId", user?._id);
        const res = await fetchUserSolvedProblems({ sheetId: sheetId, userId: user?._id, topicId: topicId });
        if (res.success) {
          setSolvedProblems(res.solvedProblems);
          console.log("solved problems", res.solvedProblems);
        } else {
          console.log("error while retrieving user progress ", res.message);
          toast.error(res.message || "Failed to load progress");
        }
      } catch (error) {
        console.error("Error retrieving progress:", error);
        if (isLikelyBackendSleepError(error)) {
          showBackendSleepNotice();
        }
        toast.error("Error retrieving progress");
      }
    };

    const retrieveProblems = async() => {
      try {
        const res = await fetchProblemsAPI({
          topicId,
          sheetId
        });
        if(res.success){
          console.log("problems", res.problems);
          setProblems(res.problems);
        } else {
          console.log(res.message);
          toast.error(res.message || "Failed to load problems");
        }
      } catch (error) {
        console.error("Error retrieving problems:", error);
        if (isLikelyBackendSleepError(error)) {
          showBackendSleepNotice();
        }
        toast.error("Error retrieving problems");
      }
    };

    const loadAllData = async () => {
      try {
        setLoading(true);
        retrieveSheet();
        await Promise.all([retrieveSheet(), retrieveUserProgress(), retrieveProblems()]);
      } finally {
        setLoading(false);
      }
    };

    loadAllData();
  }, [sheetId, topicId]);

  const handleCheckBoxChange = async (problem) => {
    const mongoProblemId = String(problem?._id || "");
    const legacyProblemId = String(problem?.problemId || "");
    const problemIdForApi = mongoProblemId || legacyProblemId;

    if (!problemIdForApi) {
      toast.error("Invalid problem id");
      return;
    }

    const isSolved = isProblemSolved(problem);

    const status = isSolved ? 'unsolved' : 'solved';

    try {
      const res = await assignUpdateProblemStatusAPI({ sheetId:sheetId,userId: user?._id, topicId: topicId, problemId: problemIdForApi, status: status });
      if (!res.success) {
        console.log("error", res.error);
        toast.error(res.message || "Failed to update status");
        return;
      }

      toast.success(res.message);

      if (isSolved) {
        setSolvedProblems(prev =>
          prev.filter((p) => {
            const currentProblemId = String(p.problemId || "");
            return (
              currentProblemId !== mongoProblemId &&
              currentProblemId !== legacyProblemId
            );
          })
        );
      }
      else {
        setSolvedProblems(prev => [...prev, { topicId: topicId, status: "solved", problemId: problemIdForApi, userId: user?._id, sheetId: sheetId }]);
      }
    } catch (error) {
      console.log("error", error);
      if (isLikelyBackendSleepError(error)) {
        showBackendSleepNotice();
        toast.error("Backend may be asleep. Please refresh the page and try again.");
        return;
      }
      toast.error("Failed to update status");
    }

  }

  return (
    <div className="min-h-screen bg-[var(--theme-background)] font-sans text-[var(--theme-text)]">
      <Navbar />
      
      {loading ? (
        <div className="flex items-center justify-center min-h-screen">
          <div className="flex flex-col items-center gap-4">
            <div className="w-16 h-16 border-4 border-slate-700 border-t-indigo-500 rounded-full animate-spin"></div>
            <p className="text-xl text-slate-400 font-medium">Loading problems...</p>
          </div>
        </div>
      ) : (
        <main className="mx-auto max-w-5xl px-4 py-8">
          {backendSleepNotice && (
            <div className="mb-5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 shadow-sm">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="font-medium">{backendSleepNotice}</p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => window.location.reload()}
                    className="rounded-md bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-amber-700"
                  >
                    Refresh page
                  </button>
                  <button
                    type="button"
                    onClick={() => setBackendSleepNotice('')}
                    className="rounded-md border border-amber-300 px-3 py-1.5 text-xs font-semibold text-amber-900 transition-colors hover:bg-amber-100"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            </div>
          )}
          <div className="flex items-center justify-between gap-4 mb-6">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-[var(--theme-muted)]">
                {sheetDetails?.sheetName || 'abc'}
              </p>
              <h1 className="mt-1 text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--theme-text)]">
                {topicName || 'Selected Topic'}
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-[var(--theme-muted)]">
                Start solving handpicked problems for {topicName}
                <span className="font-semibold text-[var(--theme-text)]">
                  
                </span>
              </p>
            </div>
            
            {/* Solved problems circle */}
            <div className="flex flex-col items-center">
              <div className="relative flex h-20 w-20 items-center justify-center rounded-full bg-slate-900/70 shadow-md shadow-emerald-500/30">
                <div className="absolute inset-[3px] rounded-full bg-gradient-to-tr from-emerald-500 via-lime-400 to-emerald-600" />
                <div className="relative flex h-14 w-14 items-center justify-center rounded-full bg-slate-950 text-white text-xs font-medium">
                  <span className="flex w-11 flex-col items-center justify-center leading-none text-center">
                    <span className="text-sm font-semibold text-emerald-300">
                      {solvedCount}
                    </span>
                    <span className="my-0.5 block h-px w-full bg-slate-300/80" />
                    <span className="text-sm font-semibold text-slate-200">
                      {totalProblemsInTopic}
                    </span>
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border-2 border-[var(--theme-border)] bg-[var(--theme-surface-strong)] shadow-sm">
            <div className="flex flex-col gap-3 border-b-2 border-[var(--theme-border)] bg-[var(--theme-surface)] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-[var(--theme-muted)]">Filter</span>
                {['all', 'easy', 'medium', 'hard'].map((difficulty) => (
                  <button
                    key={difficulty}
                    type="button"
                    onClick={() => setDifficultyFilter(difficulty)}
                    className={`px-3 py-1 rounded-full text-[11px] font-semibold border transition-colors ${difficultyFilter === difficulty ? 'bg-indigo-500 text-white border-indigo-500' : 'bg-[var(--theme-surface-strong)] text-[var(--theme-muted)] border-[var(--theme-border)] hover:bg-black/5'}`}
                  >
                    {difficulty.charAt(0).toUpperCase() + difficulty.slice(1)}
                  </button>
                ))}
              </div>

              <div className="w-full sm:w-80">
                <div className="flex items-center rounded-md border border-[var(--theme-border)] bg-[var(--theme-surface-strong)] px-3 py-2 shadow-sm focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    className="mr-2 h-4 w-4 text-slate-400"
                    aria-hidden="true"
                  >
                    <circle cx="11" cy="11" r="7"></circle>
                    <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                  </svg>
                  <input
                    id="problem-search"
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search problem name"
                    className="w-full bg-transparent text-sm text-[var(--theme-text)] placeholder:text-[var(--theme-muted)] focus:outline-none"
                  />
                  {searchTerm && (
                    <button
                      type="button"
                      onClick={() => setSearchTerm('')}
                      className="ml-2 rounded px-2 py-0.5 text-xs font-semibold text-[var(--theme-muted)] hover:bg-black/5"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>
            </div>
            <table className="min-w-full border-collapse text-[13px]">
              <thead className="border-b-2 border-[var(--theme-border)] bg-[var(--theme-surface)]">
                <tr>
                  <th className="px-4 py-3 text-left text-[11px] font-medium text-[var(--theme-muted)] tracking-wide ">
                    S.No
                  </th>
                  <th className="px-4 py-3 text-left text-[11px] font-medium text-[var(--theme-muted)] tracking-wide">
                    Problem Name
                  </th>
                  <th className="px-4 py-3 text-left text-[11px] font-medium text-[var(--theme-muted)] tracking-wide">
                    Difficulty
                  </th>
                  <th className="px-6 py-3 text-left text-[11px] font-medium text-[var(--theme-muted)] tracking-wide">
                    Leetcode
                  </th>
                  <th className="px-4 py-3 text-left text-[11px] font-medium text-[var(--theme-muted)] tracking-wide">
                    GFG
                  </th>
                  <th className="px-4 py-3 text-left text-[11px] font-medium text-[var(--theme-muted)] tracking-wide">
                    CodingNinjas
                  </th>
                  <th className="px-4 py-3 text-center text-[11px] font-medium text-[var(--theme-muted)] tracking-wide">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="text-sm">
                {filteredProblems?.map((problem, index) => (
                  <tr key={index} className={`${isProblemSolved(problem) ? 'bg-green-600/25' : ''} border-b-2 border-[var(--theme-border)] transition-colors`}>
                    <td className="px-4 py-3 text-left text-[13px] font-medium text-[var(--theme-muted)] border-r-2 border-[var(--theme-border)]">
                      {index + 1}
                    </td>
                    <td className="px-4 py-3 text-left text-[13px] font-medium text-[var(--theme-text)] border-r-2 border-[var(--theme-border)]">
                      <div className="flex min-w-52 items-center justify-between gap-2">
                        <span className="min-w-0 flex-1 break-words">{problem.problemName}</span>
                        <Link className="problem-tutor" to={'/tutor?problem='+problem._id}
                          state={{problem}} aria-label={'Ask AI about '+problem.problemName}
                          title={'Get a hint or explanation for '+problem.problemName}>
                          <TutorBot/> Ask AI
                        </Link>
                      </div>
                    </td>
                    <td className={`${getDifficultyTextClass(problem?.difficulty)} px-4 py-3 text-left text-[13px] font-medium  border-r-2 border-[var(--theme-border)]`}>
                      {normalizeDifficulty(problem?.difficulty)
                        ? normalizeDifficulty(problem?.difficulty).charAt(0).toUpperCase() + normalizeDifficulty(problem?.difficulty).slice(1)
                        : '-'}
                    </td>
                    <td className="px-6 py-3 text-left text-[13px] font-medium text-[var(--theme-muted)] border-r-2 border-[var(--theme-border)] ">
                      {problem?.links?.lc_link ? (
                        <a
                          href={problem.links.lc_link}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center rounded-full border border-violet-200 px-3 py-1 text-[11px] font-semibold text-violet-700 hover:bg-violet-50 hover:border-violet-300 transition-colors"
                        >
                          Link
                        </a>
                      ) : (
                        <span className="text-[var(--theme-muted)]">-</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-left text-[13px] font-medium text-[var(--theme-muted)] border-r-2 border-[var(--theme-border)] ">
                      {problem?.links?.gc_link || problem?.links?.gfg_link ? (
                        <a
                          href={problem.links.gc_link || problem.links.gfg_link}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center rounded-full border border-violet-200 px-3 py-1 text-[11px] font-semibold text-violet-700 hover:bg-violet-50 hover:border-violet-300 transition-colors"
                        >
                          Link
                        </a>
                      ) : (
                        <span className="text-[var(--theme-muted)]">-</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-left text-[13px] font-medium text-[var(--theme-muted)] border-r-2 border-[var(--theme-border)] ">
                      {problem?.links?.coding_ninjas_link ? (
                        <a
                          href={problem.links.coding_ninjas_link}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center rounded-full border border-violet-200 px-3 py-1 text-[11px] font-semibold text-violet-700 hover:bg-violet-50 hover:border-violet-300 transition-colors"
                        >
                          Link
                        </a>
                      ) : (
                        <span className="text-[var(--theme-muted)]">-</span>
                      )}
                    </td>
                    <td className="px-6 py-3 text-left text-[18px] font-medium text-[var(--theme-muted)] border-r-2 border-[var(--theme-border)]">
                      <input
                        checked={isProblemSolved(problem)}
                        type="checkbox"
                        onChange={() => handleCheckBoxChange(problem)}
                      />
                    </td>
                  </tr>
                ))}
                {filteredProblems?.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-6 text-center text-sm font-medium text-[var(--theme-muted)]">
                      No problems found for selected filters/search.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </main>
      )}
    </div>
  );
};

export default StriversproblemsView;

