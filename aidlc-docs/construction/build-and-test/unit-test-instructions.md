# Unit Test Execution - Unit 1: Customer Frontend

**Unit**: Customer Frontend (Next.js)  
**Test Framework**: Vitest + React Testing Library  
**Coverage Target**: >60%  
**Date**: 2026-08-31

---

## Prerequisites

- Build completed successfully
- Dependencies installed (`npm install`)
- Environment configured (`.env.local`)

---

## Run All Unit Tests

### Command

```bash
cd apps/customer-frontend
npm run test
```

**Expected Output**:
- Test suite runs with progress indicator
- All tests pass (✓)
- Test coverage summary displayed
- Exit code 0 (success)

**Expected Results**:
- Total Tests: 3+
- Passed: 3+
- Failed: 0
- Coverage: 60%+

---

## Test Categories

### 1. Hook Tests

**File**: `tests/hooks/useNetworkStatus.test.ts`

**Tests**:
- ✓ Returns online status
- ✓ Detects offline status
- ✓ Detects online status after offline

**Run Specific Test**:
```bash
npm run test useNetworkStatus
```

**Coverage Focus**:
- Network detection logic
- Event listener setup/cleanup
- State updates

---

### 2. Context Tests

**File**: `tests/context/CartContext.test.tsx`

**Tests**:
- ✓ Initializes with empty cart
- ✓ Adds item to cart
- ✓ Removes item from cart
- ✓ Clears cart

**Run Specific Test**:
```bash
npm run test CartContext
```

**Coverage Focus**:
- Cart state management
- Add/remove/clear operations
- Item quantity calculations
- localStorage persistence

---

### 3. Component Tests (Framework Ready)

**Test Files to Implement**:
- `tests/components/Button.test.tsx`
- `tests/components/Modal.test.tsx`
- `tests/components/MenuItem.test.tsx`
- `tests/components/CartItem.test.tsx`

**Example Test**:
```bash
npm run test Button
```

---

## View Test Coverage

### Generate Coverage Report

```bash
# Generate HTML coverage report
npm run test:coverage
```

**Output Files**:
- `coverage/index.html` — Interactive HTML report
- `coverage/lcov.info` — LCOV format for CI/CD
- `coverage/coverage-final.json` — JSON format

**Open Report**:
```bash
open coverage/index.html        # macOS
xdg-open coverage/index.html    # Linux
start coverage/index.html       # Windows
```

### Coverage Thresholds

| Metric | Target | Actual |
|--------|--------|--------|
| Lines | 60% | Check with coverage report |
| Functions | 60% | Check with coverage report |
| Branches | 50% | Check with coverage report |
| Statements | 60% | Check with coverage report |

---

## Watch Mode Development

### Run Tests in Watch Mode

```bash
npm run test:watch
# Or use Vitest UI
npm run test:ui
```

**Features**:
- Re-run tests on file changes
- Immediate feedback
- Interactive UI for test selection
- Coverage visualization

**Usage**:
- `w` — Show help menu
- `a` — Run all tests
- `p` — Filter by file name
- `f` — Run only failed tests
- `q` — Quit watch mode

---

## Run Specific Test Files

```bash
# Run specific test file
npm run test useNetworkStatus.test.ts

# Run tests matching pattern
npm run test --grep "Network"

# Run tests for single feature
npm run test -- tests/context/
```

---

## Debugging Tests

### Debug Single Test

```bash
# Run tests with debugging
node --inspect-brk ./node_modules/vitest/vitest.mjs run tests/hooks/useNetworkStatus.test.ts
```

### View Test Output

```bash
# Run with verbose output
npm run test -- --reporter=verbose
```

### Check Test Execution Time

```bash
# Show slowest tests
npm run test -- --reporter=verbose --report
```

---

## Fix Failing Tests

### Step 1: Identify Failing Test

```bash
npm run test
# Note the failing test file and test name
```

### Step 2: Run Failing Test Only

```bash
npm run test useNetworkStatus -- --reporter=verbose
```

### Step 3: Review Error Message

- Check actual vs expected values
- Look for assertion failures
- Check setup/teardown issues

### Step 4: Fix Code or Test

- Update implementation to fix the test
- OR update test if requirements changed

### Step 5: Verify Fix

```bash
npm run test
# Confirm all tests now pass
```

---

## Testing Strategy

### Unit Tests Focus

1. **Hook Logic** — Business logic in custom hooks
2. **Context State** — State management and reducers
3. **Utility Functions** — Pure functions in `lib/`
4. **Type Safety** — Type definitions validation

### What NOT to Test

- ❌ React rendering (covered by integration tests)
- ❌ Third-party library internals
- ❌ Next.js built-in features
- ❌ External API calls (mock instead)

### Testing Best Practices

1. **Test Behavior, Not Implementation**
   ```typescript
   // Good: Test what user sees
   expect(result.current.state.items).toHaveLength(1)
   
   // Bad: Test internal details
   expect(dispatch).toHaveBeenCalledWith(...)
   ```

2. **Use Meaningful Test Names**
   ```typescript
   // Good: Describes what it tests
   it('adds item to cart and updates localStorage', () => {})
   
   // Bad: Vague description
   it('works correctly', () => {})
   ```

3. **Keep Tests Isolated**
   ```typescript
   beforeEach(() => {
     localStorage.clear()
     queryClient.clear()
   })
   ```

---

## Test Coverage Goals

### Phase 1 (MVP)
- **Target**: >60% coverage
- **Focus**: Core hooks, contexts, utilities
- **Scope**: Critical business logic only

### Phase 2 (Post-MVP)
- **Target**: >80% coverage
- **Focus**: Components, integrations
- **Scope**: Add component tests, integration tests

---

## Continuous Integration

### GitHub Actions Example

```yaml
name: Tests
on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      
      - run: npm install
      - run: npm run test -- --coverage
      
      - uses: codecov/codecov-action@v3
        with:
          files: ./coverage/lcov.info
```

---

## Common Test Issues

### Issue: Tests Timeout

**Cause**: Async operation takes too long

**Solution**:
```typescript
it('loads data', async () => {
  // Increase timeout for this test
}, { timeout: 10000 })

// Or globally in vitest.config.ts
test: {
  testTimeout: 10000
}
```

### Issue: "Cannot find module" Error

**Cause**: Path alias not configured in test environment

**Solution**:
```typescript
// vitest.config.ts
resolve: {
  alias: {
    '@': path.resolve(__dirname, './src'),
  },
}
```

### Issue: localStorage Not Available

**Cause**: Test environment doesn't provide localStorage

**Solution**:
```typescript
// vitest.config.ts
test: {
  environment: 'jsdom',  // Provides localStorage
}
```

---

## Success Criteria

✅ All tests pass (0 failures)  
✅ Coverage ≥60%  
✅ No console errors or warnings  
✅ Build passes after tests  
✅ Test execution completes in <30 seconds  

