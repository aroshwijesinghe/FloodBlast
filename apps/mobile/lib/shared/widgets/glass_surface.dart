import 'dart:ui';
import 'package:flutter/material.dart';
import '../theme/app_theme.dart';

/// Lightweight, theme-aware frosted glass surface tuned for budget Android devices.
class GlassSurface extends StatefulWidget {
  final Widget child;
  final EdgeInsetsGeometry padding;
  final EdgeInsetsGeometry? margin;
  final BorderRadiusGeometry? borderRadius;
  final double blurSigma;
  final Color? tintColor;
  final VoidCallback? onTap;
  final String? semanticLabel;

  const GlassSurface({
    super.key,
    required this.child,
    this.padding = const EdgeInsets.all(AppSpacing.lg),
    this.margin,
    this.borderRadius,
    this.blurSigma = 12,
    this.tintColor,
    this.onTap,
    this.semanticLabel,
  });

  @override
  State<GlassSurface> createState() => _GlassSurfaceState();
}

class _GlassSurfaceState extends State<GlassSurface> {
  bool _pressed = false;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final scheme = theme.colorScheme;
    final isDark = theme.brightness == Brightness.dark;
    final radius = widget.borderRadius ?? BorderRadius.circular(AppRadii.lg);

    final fill = widget.tintColor ??
        (isDark
            ? scheme.surfaceContainerHigh.withValues(alpha: 0.72)
            : Colors.white.withValues(alpha: 0.78));

    final borderColor = isDark
        ? Colors.white.withValues(alpha: 0.16)
        : Colors.white.withValues(alpha: 0.85);

    final outerStroke = isDark
        ? scheme.primary.withValues(alpha: 0.18)
        : scheme.primary.withValues(alpha: 0.12);

    Widget content = ClipRRect(
      borderRadius: radius,
      child: BackdropFilter(
        filter: ImageFilter.blur(
          sigmaX: widget.blurSigma,
          sigmaY: widget.blurSigma,
        ),
        child: DecoratedBox(
          decoration: BoxDecoration(
            color: fill,
            borderRadius: radius,
            border: Border.all(color: borderColor, width: 1),
          ),
          child: widget.onTap != null
              ? Material(
                  type: MaterialType.transparency,
                  child: InkWell(
                    onTap: widget.onTap,
                    onHighlightChanged: (v) {
                      if (_pressed != v) setState(() => _pressed = v);
                    },
                    borderRadius: radius is BorderRadius ? radius : null,
                    child: Padding(
                      padding: widget.padding,
                      child: widget.child,
                    ),
                  ),
                )
              : Padding(
                  padding: widget.padding,
                  child: widget.child,
                ),
        ),
      ),
    );

    content = DecoratedBox(
      decoration: BoxDecoration(
        borderRadius: radius,
        border: Border.all(color: outerStroke, width: 1),
        boxShadow: [
          BoxShadow(
            color: (isDark ? Colors.black : scheme.primary).withValues(
              alpha: isDark ? 0.32 : 0.1,
            ),
            blurRadius: 20,
            offset: const Offset(0, 8),
          ),
        ],
      ),
      child: content,
    );

    if (widget.onTap != null) {
      content = AnimatedScale(
        scale: _pressed ? 0.985 : 1.0,
        duration: const Duration(milliseconds: 120),
        curve: Curves.easeOutCubic,
        child: content,
      );
    }

    if (widget.margin != null) {
      content = Padding(padding: widget.margin!, child: content);
    }

    if (widget.semanticLabel != null) {
      content = Semantics(
        label: widget.semanticLabel,
        button: widget.onTap != null,
        child: content,
      );
    }

    return content;
  }
}

/// Subtle adaptive atmospheric gradient backdrop so frosted glass surfaces have depth.
class GlassBackdrop extends StatelessWidget {
  final Widget child;

  const GlassBackdrop({super.key, required this.child});

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return DecoratedBox(
      decoration: BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: isDark
              ? [
                  const Color(0xFF0B1624),
                  Color.alphaBlend(
                    scheme.primary.withValues(alpha: 0.14),
                    const Color(0xFF0F1F30),
                  ),
                  const Color(0xFF0C1824),
                ]
              : [
                  const Color(0xFFE7F1FC),
                  const Color(0xFFF3F8FD),
                  const Color(0xFFE4F2EE),
                ],
        ),
      ),
      child: child,
    );
  }
}
