import 'package:flood_blast/app/app_language.dart';
import 'package:flutter/material.dart';
import '../../core/network/connection_evaluator.dart';
import '../theme/app_theme.dart';
import 'glass_surface.dart';

class ConnectionStatusBar extends StatelessWidget {
  final bool isOffline;
  final bool isPoorConnection;
  final VoidCallback? onRetry;

  const ConnectionStatusBar({
    super.key,
    required this.isOffline,
    this.isPoorConnection = false,
    this.onRetry,
  });

  @override
  Widget build(BuildContext context) {
    if (!isOffline && !isPoorConnection) return const SizedBox.shrink();

    final scheme = Theme.of(context).colorScheme;
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final tint = isOffline
        ? (isDark ? const Color(0xCC9E1C1C) : const Color(0xE0C62828))
        : (isDark ? const Color(0xCCB85A00) : const Color(0xE0C45A00));
    final message = isOffline
        ? context.tr('offline')
        : context.tr('poorConnection');

    return Semantics(
      liveRegion: true,
      label: message,
      child: GlassSurface(
        margin: const EdgeInsets.symmetric(
          horizontal: AppSpacing.md,
          vertical: AppSpacing.xs,
        ),
        padding: const EdgeInsets.symmetric(
          horizontal: AppSpacing.md,
          vertical: AppSpacing.sm,
        ),
        borderRadius: BorderRadius.circular(AppRadii.md),
        blurSigma: 10,
        tintColor: tint,
        child: Row(
          children: [
            Icon(
              isOffline
                  ? Icons.wifi_off_rounded
                  : Icons.signal_cellular_connected_no_internet_4_bar_rounded,
              color: Colors.white,
              size: 18,
            ),
            const SizedBox(width: AppSpacing.sm),
            Expanded(
              child: Text(
                message,
                style: Theme.of(context).textTheme.labelMedium?.copyWith(
                      color: Colors.white,
                      fontWeight: FontWeight.w700,
                    ),
              ),
            ),
            if (onRetry != null)
              IconButton(
                onPressed: onRetry,
                tooltip: context.tr('all'),
                icon: Icon(
                  Icons.refresh_rounded,
                  color: scheme.onError,
                  size: 18,
                ),
                constraints: const BoxConstraints(minWidth: 36, minHeight: 36),
                padding: EdgeInsets.zero,
              ),
          ],
        ),
      ),
    );
  }
}

/// Evaluates network quality once on mount (and on manual refresh) without modifying BLoCs.
class LiveConnectionBanner extends StatefulWidget {
  const LiveConnectionBanner({super.key});

  @override
  State<LiveConnectionBanner> createState() => _LiveConnectionBannerState();
}

class _LiveConnectionBannerState extends State<LiveConnectionBanner> {
  final ConnectionEvaluator _evaluator = ConnectionEvaluator();
  ConnectionQuality _quality = ConnectionQuality.good4G;

  @override
  void initState() {
    super.initState();
    _check();
  }

  Future<void> _check() async {
    try {
      final result = await _evaluator.evaluate();
      if (mounted && result != _quality) {
        setState(() => _quality = result);
      }
    } catch (_) {
      // Keep UI resilient if connectivity plugin is unavailable in tests.
    }
  }

  @override
  Widget build(BuildContext context) {
    return ConnectionStatusBar(
      isOffline: _quality == ConnectionQuality.offline,
      isPoorConnection: _quality == ConnectionQuality.poor2G,
      onRetry: _check,
    );
  }
}
