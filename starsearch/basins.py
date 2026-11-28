"""Fixed points, basins of attraction and convergence rates for the MH chain.

Inspired by S. A. Levin, "Topics in the Theory of Iteration of Analytic Functions of One
Variable and Some Applications" (Princeton senior thesis, 1975). There, iterates z -> R(z)
converge to an attractive fixed point w = R(w) at a rate set by the multiplier |R'(w)| < 1,
and the starting points that end at w form its basin of attraction.

For a Markov chain the same picture is exact on the space of distributions:
  * the posterior pi is the fixed point of the transition kernel: pi K = pi;
  * the distance to pi shrinks like lambda_2 ** n, where lambda_2 < 1 is the kernel's
    second-largest eigenvalue (the analogue of the multiplier); 1 / (1 - lambda_2) is the
    relaxation time in steps;
  * a chain that mostly climbs uphill (small random-walk steps) behaves like iteration toward
    a local maximum, so each posterior peak has a basin of starting frequencies that get
    trapped there.

All functions work on a fine frequency grid, where the kernel is an explicit matrix.
"""
import numpy as np


def mh_kernel(logp, grid, step=None, p_jump=0.0):
    """Explicit Metropolis-Hastings transition matrix on a grid.

    Proposal: with prob 1 - p_jump a Gaussian random-walk step of s.d. `step`, with prob
    p_jump a uniform jump anywhere on the grid. Both pieces are symmetric, so the
    acceptance is min(1, pi_j / pi_i). Proposal mass that falls off the grid is rejected,
    which keeps the kernel exactly reversible with respect to pi."""
    M = len(grid)
    df = grid[1] - grid[0]
    Q = np.zeros((M, M))
    if p_jump < 1:
        dist = grid[None, :] - grid[:, None]
        Q += (1 - p_jump) * np.exp(-0.5 * (dist / step) ** 2) / (np.sqrt(2 * np.pi) * step) * df
    if p_jump > 0:
        Q += p_jump / M
    np.fill_diagonal(Q, 0.0)
    A = np.minimum(1.0, np.exp(logp[None, :] - logp[:, None]))
    K = Q * A
    K[np.arange(M), np.arange(M)] = 1.0 - K.sum(axis=1)
    return K


def spectrum(K, pi):
    """Eigenvalues of a pi-reversible kernel (real, via the symmetrised matrix).
    Returns (eigenvalues sorted high to low, fixed-point residual |pi K - pi|_1)."""
    s = np.sqrt(pi)
    S = (s[:, None] * K) / s[None, :]
    S = 0.5 * (S + S.T)                         # exact symmetry up to round-off
    lam = np.linalg.eigvalsh(S)[::-1]
    return lam, float(np.abs(pi @ K - pi).sum())


def relaxation_time(lam):
    """1 / (1 - lambda_2): steps for the distance to pi to shrink by a factor e."""
    return float(1.0 / (1.0 - lam[1]))


def basins(logp):
    """Steepest-ascent basins on the grid: each starting index climbs to a local maximum.
    Returns (label of the maximum each start reaches, array of local-maximum indices)."""
    M = len(logp)
    nxt = np.arange(M)
    for i in range(M):
        best = i
        for j in (i - 1, i + 1):
            if 0 <= j < M and logp[j] > logp[best]:
                best = j
        nxt[i] = best
    end = np.arange(M)
    for _ in range(M):                          # follow pointers until every start is at a maximum
        new = nxt[end]
        if np.array_equal(new, end):
            break
        end = new
    peaks = np.unique(end)
    return end, peaks
