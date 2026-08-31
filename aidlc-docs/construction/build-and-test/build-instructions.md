# Build Instructions - Unit 1: Customer Frontend

**Unit**: Customer Frontend (Next.js)  
**Build Tool**: npm + Next.js  
**Date**: 2026-08-31

---

## Prerequisites

### System Requirements
- **Node.js**: 18.17+
- **npm**: 9.0+
- **Disk Space**: 500MB+ (node_modules + build artifacts)
- **Memory**: 2GB+ for build process

### Environment Setup
- **OS**: Linux, macOS, or Windows
- **Shell**: bash, zsh, or PowerShell
- **Git**: Required for dependency management

---

## Build Steps

### Step 1: Install Dependencies

```bash
cd apps/customer-frontend
npm install
```

**Expected Output**:
- ~500+ packages installed
- No critical vulnerabilities
- Successful installation message

**Troubleshooting**:
- **Issue**: `npm ERR! code ERESOLVE`
  - Solution: `npm install --legacy-peer-deps`
- **Issue**: Permission denied on node_modules
  - Solution: `sudo chown -R $USER:$USER node_modules`

---

### Step 2: Configure Environment

```bash
# Copy environment template
cp .env.local.example .env.local

# Edit .env.local with your configuration
# Example:
# NEXT_PUBLIC_API_BASE_URL=http://localhost:3001/api
# NEXT_PUBLIC_SSE_BASE_URL=http://localhost:3001
```

**Required Environment Variables**:
- `NEXT_PUBLIC_API_BASE_URL` — Backend API endpoint
- `NEXT_PUBLIC_SSE_BASE_URL` — SSE stream endpoint

---

### Step 3: Type Check

```bash
# Run TypeScript compiler check
npm run build
```

**Expected Output**:
- No TypeScript errors
- All types correctly resolved
- Build completes without errors

**Troubleshooting**:
- **Issue**: Type errors in components
  - Solution: Check `tsconfig.json` strict mode and fix reported issues

---

### Step 4: Build for Production

```bash
# Create optimized production build
npm run build
```

**Build Output**:
- `.next/` directory created (~200MB)
- Build cache in `.next/cache/`
- Production-optimized bundles

**Expected Artifacts**:
- `Next.js server` ready for `next start`
- Optimized JavaScript bundles (code-split per route)
- Static assets optimized

**Build Time**: ~30-60 seconds (first build)

---

### Step 5: Verify Build Success

#### Check Build Output

```bash
# Verify build artifacts exist
ls -la .next/
```

**Expected Files**:
- `.next/static/` — CSS and JavaScript chunks
- `.next/server/` — Server-side rendering code
- `.next/standalone/` — Optional self-contained build

#### Check for Build Warnings

```bash
# Review build output for warnings
npm run build 2>&1 | grep -i warning
```

**Acceptable Warnings**:
- Image optimization warnings (non-critical)
- Font loading optimizations
- Static export considerations

**Critical Errors** (Stop if found):
- TypeScript compilation errors
- Unresolved imports
- Dependency conflicts

---

### Step 6: Verify Configuration Files

```bash
# Verify config files are valid
cat tsconfig.json | jq . > /dev/null && echo "✓ tsconfig.json valid"
cat next.config.js | node -c && echo "✓ next.config.js valid"
```

---

## Production Build Verification

### Test Production Build Locally

```bash
# Start production server
npm run start
```

**Expected**:
- Server starts on `http://localhost:3000`
- No errors in console
- App is responsive

### Test Routes

```bash
# Test main routes
curl http://localhost:3000/          # Should redirect to /init
curl http://localhost:3000/init      # Should load session init page
curl http://localhost:3000/menu      # Should require session
```

---

## Common Build Issues

### Issue: Build Fails with "ENOSPC" Error

**Cause**: Not enough disk space

**Solution**:
```bash
# Clean previous builds
rm -rf .next node_modules
npm cache clean --force

# Increase available space and retry
npm install
npm run build
```

### Issue: Build Fails with Memory Error

**Cause**: Insufficient memory during bundling

**Solution**:
```bash
# Increase Node.js memory limit
NODE_OPTIONS="--max-old-space-size=4096" npm run build
```

### Issue: Build Fails with TypeScript Errors

**Cause**: Type mismatches or missing types

**Solution**:
```bash
# Check specific errors
npm run build 2>&1 | head -50

# Fix type issues in source code
# Then rebuild
npm run build
```

### Issue: Build Fails with Module Not Found

**Cause**: Missing dependencies or import path issues

**Solution**:
```bash
# Reinstall dependencies
rm -rf node_modules package-lock.json
npm install

# Clear build cache
rm -rf .next
npm run build
```

---

## Build Output Locations

| File/Directory | Purpose |
|---|---|
| `.next/static/` | Compiled CSS and JavaScript |
| `.next/server/` | Server-side rendering code |
| `.next/cache/` | Build cache (safe to delete) |
| `public/` | Static assets (if any) |

---

## Build Performance Tips

1. **First Build**: 30-60 seconds (includes TypeScript checks)
2. **Incremental Builds**: 5-10 seconds (with cache)
3. **Cache Handling**: Delete `.next/cache/` if seeing stale data
4. **Parallel Builds**: npm handles this automatically

---

## Deployment Artifacts

After successful build:

```bash
# Create deployment package
tar -czf customer-frontend-build.tar.gz .next public package.json package-lock.json

# Deploy to server
scp customer-frontend-build.tar.gz user@server:/var/www/

# On server
cd /var/www/
tar -xzf customer-frontend-build.tar.gz
npm ci --production
npm start
```

---

## Success Criteria

✅ Build completes without errors  
✅ No TypeScript compilation errors  
✅ All dependencies installed successfully  
✅ Production build artifacts created in `.next/`  
✅ `npm start` successfully starts the server  
✅ Routes are accessible and responsive  

