'use client'

import { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { ShoppingBag, Check, Lock, Sparkles, Star } from 'lucide-react'
import { useGameStore, SKINS, type SkinId, type SkinDefinition } from '@/lib/game-store'

interface SkinShopProps {
  open: boolean
  onClose: () => void
}

export function SkinShop({ open, onClose }: SkinShopProps) {
  const coins = useGameStore(s => s.coins)
  const ownedSkins = useGameStore(s => s.ownedSkins)
  const activeSkin = useGameStore(s => s.activeSkin)
  const purchaseSkin = useGameStore(s => s.purchaseSkin)
  const equipSkin = useGameStore(s => s.equipSkin)

  const [purchasing, setPurchasing] = useState(false)

  const handleAction = (skin: SkinDefinition) => {
    if (activeSkin === skin.id) return

    if (ownedSkins.includes(skin.id)) {
      // 已拥有 → 穿戴
      equipSkin(skin.id)
      onClose()
    } else if (coins >= skin.price) {
      // 足够金币 → 购买
      setPurchasing(true)
      const ok = purchaseSkin(skin.id)
      if (ok) {
        equipSkin(skin.id)
        setTimeout(() => {
          setPurchasing(false)
          onClose()
        }, 600)
      }
    }
  }

  const skinList: SkinDefinition[] = [SKINS.default, SKINS.deepsea, SKINS.cyber]

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[400px] bg-card border-border p-0 overflow-hidden">
        <DialogHeader className="px-6 pt-5 pb-3 border-b border-border/50">
          <DialogTitle className="flex items-center gap-2 text-foreground">
            <ShoppingBag className="w-5 h-5 text-primary" />
            小精灵衣橱
          </DialogTitle>
        </DialogHeader>

        {/* 金币余额 */}
        <div className="px-6 py-3 border-b border-border/50">
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">当前金币</span>
            <span className="text-lg font-bold text-primary font-mono">
              🪙 {coins.toLocaleString()}
            </span>
          </div>
        </div>

        {/* 皮肤列表 */}
        <div className="px-6 py-4 space-y-3 max-h-[380px] overflow-y-auto">
          {skinList.map((skin) => {
            const owned = ownedSkins.includes(skin.id)
            const active = activeSkin === skin.id
            const canAfford = coins >= skin.price

            return (
              <div
                key={skin.id}
                className={`
                  relative rounded-2xl border-2 p-4 transition-all duration-300
                  ${active
                    ? 'border-primary bg-primary/10 shadow-lg shadow-primary/10'
                    : owned
                      ? 'border-primary/30 bg-card'
                      : 'border-border bg-card hover:border-muted-foreground/30'
                  }
                `}
              >
                {/* 价格标签 */}
                {skin.price > 0 && !owned && (
                  <div className="absolute top-3 right-3">
                    <span className={`
                      text-xs font-mono px-2 py-1 rounded-full
                      ${canAfford
                        ? 'bg-primary/20 text-primary'
                        : 'bg-destructive/10 text-destructive'
                      }
                    `}>
                      🪙 {skin.price}
                    </span>
                  </div>
                )}

                {skin.price === 0 && (
                  <div className="absolute top-3 right-3">
                    <span className="text-xs px-2 py-1 rounded-full bg-accent/20 text-accent font-medium">
                      免费
                    </span>
                  </div>
                )}

                {/* 皮肤信息 */}
                <div className="flex items-center gap-4">
                  {/* 预览色块 */}
                  <div
                    className="w-16 h-16 rounded-2xl flex items-center justify-center text-2xl flex-shrink-0"
                    style={{
                      background: `linear-gradient(135deg, ${skin.color}, ${skin.color}44)`,
                      boxShadow: `0 8px 32px ${skin.color}22`,
                    }}
                  >
                    {active ? (
                      <Sparkles className="w-8 h-8 text-white animate-pulse" />
                    ) : (
                      <span>{skin.icon}</span>
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-foreground">{skin.name}</p>
                      {active && (
                        <Star className="w-3.5 h-3.5 text-primary fill-primary" />
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">{skin.subtitle}</p>

                    {/* 操作按钮 */}
                    <div className="mt-2">
                      {active ? (
                        <Button
                          size="sm"
                          disabled
                          className="w-full gap-2 opacity-70"
                        >
                          <Check className="w-3.5 h-3.5" />
                          穿戴中
                        </Button>
                      ) : owned ? (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleAction(skin)}
                          className="w-full gap-2 border-primary/50 text-primary hover:bg-primary/10"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          穿戴
                        </Button>
                      ) : canAfford ? (
                        <Button
                          size="sm"
                          onClick={() => handleAction(skin)}
                          disabled={purchasing}
                          className="w-full gap-2"
                        >
                          🪙 购买
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled
                          className="w-full gap-2 text-muted-foreground"
                        >
                          <Lock className="w-3.5 h-3.5" />
                          金币不足
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        {/* 底部提示 */}
        <div className="px-6 pb-5 pt-2 text-center">
          <p className="text-[11px] text-muted-foreground/60">
            完成任务赚取金币，解锁更多精美皮肤
          </p>
        </div>
      </DialogContent>
    </Dialog>
  )
}
