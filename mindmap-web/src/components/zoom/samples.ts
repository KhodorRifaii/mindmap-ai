import type { Source } from "./extract";

/**
 * Sample lectures for the /preview/zoom demo. Example text written for the preview,
 * always labelled "Sample lecture, example text". They go through the same extraction as a dropped file.
 */
export type Sample = { id: string; label: string; subject: string; source: Source };

const BIOLOGY = `Every cell is wrapped in a plasma membrane, a thin lipid bilayer that decides what gets in and what stays out. The lipid bilayer is made of phospholipids with water-loving heads and water-fearing tails. Small, uncharged molecules such as oxygen and carbon dioxide slip straight through the lipid bilayer. Larger or charged particles need help from membrane proteins. How a substance crosses depends on its size, its charge and the concentration gradient across the membrane. A concentration gradient is simply a difference in how much of a substance sits on each side. Transport that follows the concentration gradient needs no energy from the cell.

That energy-free movement is called passive transport. Simple diffusion is the plainest kind of passive transport: molecules spread from high concentration to low concentration until they are evenly mixed. Diffusion is faster when the concentration gradient is steep and the temperature is high. Osmosis is the diffusion of water across a selectively permeable membrane. In osmosis, water moves toward the side with more dissolved solute. A cell placed in a hypotonic solution gains water by osmosis and may swell. A cell in a hypertonic solution loses water by osmosis and shrinks. Plant cells resist bursting because the cell wall pushes back against osmosis.

Ions and sugars cannot cross the lipid bilayer alone, so they use facilitated diffusion. Facilitated diffusion is still passive transport, because the molecules move down their concentration gradient. Channel proteins form water-filled pores that let specific ions pass through the membrane. Some channel proteins open only when a signal arrives, which is how nerve cells fire. Carrier proteins bind one molecule, change shape and release it on the other side. Carrier proteins can become saturated, so facilitated diffusion has a top speed. Glucose enters most cells through carrier proteins by facilitated diffusion.

Sometimes a cell must move a substance against its concentration gradient. Moving molecules uphill is active transport, and active transport always costs the cell energy. The energy for active transport usually comes from ATP. The sodium-potassium pump is the classic example of active transport. Each cycle, the sodium-potassium pump uses one ATP to push three sodium ions out and two potassium ions in. The sodium-potassium pump keeps the concentration gradient that nerve cells rely on. Very large particles enter by endocytosis and leave by exocytosis, which also use ATP. Together, passive transport and active transport let the plasma membrane control the inside of the cell.`;

const ECONOMICS = `A market is any place where buyers and sellers meet to trade. Demand describes how much of a good buyers want at each price. The law of demand says that when the price rises, the quantity demanded falls. A demand curve slopes downward because higher prices push buyers toward substitutes. Income, tastes and the price of substitutes can shift the whole demand curve. A shift of the demand curve is different from a movement along the demand curve.

Supply describes how much sellers will offer at each price. The law of supply says that a higher price raises the quantity supplied. A supply curve slopes upward because a higher price covers higher production costs. Production costs, technology and taxes can shift the supply curve. When production costs fall, the supply curve shifts to the right.

The market price settles where the demand curve and the supply curve cross. At that equilibrium price, the quantity demanded equals the quantity supplied. Above the equilibrium price, sellers face a surplus and cut prices. Below the equilibrium price, buyers face a shortage and bid prices up. A shift of the demand curve or the supply curve moves the market to a new equilibrium price.

Price elasticity of demand measures how strongly the quantity demanded reacts to a price change. Goods with close substitutes usually have high price elasticity of demand. Necessities such as insulin have low price elasticity of demand. Governments sometimes set a price ceiling below the equilibrium price, which creates a shortage. A price floor above the equilibrium price, such as a minimum wage, can create a surplus. Taxes raise production costs, shift the supply curve and change the equilibrium price that buyers pay.`;

const ARABIC = `يحيط بكل خلية غشاء بلازمي رقيق يتحكم فيما يدخل الخلية وما يخرج منها. يتكون الغشاء البلازمي من طبقة دهنية مزدوجة تتخللها بروتينات غشائية. تعبر الجزيئات الصغيرة مثل الأكسجين الطبقة الدهنية المزدوجة مباشرة. أما الأيونات والسكريات فتحتاج إلى البروتينات الغشائية لتعبر.

يسمى انتقال المواد من التركيز المرتفع إلى التركيز المنخفض النقل السلبي. لا يحتاج النقل السلبي إلى طاقة من الخلية لأنه يسير مع فرق التركيز. الانتشار البسيط أبسط أشكال النقل السلبي. الخاصية الأسموزية هي انتشار الماء عبر الغشاء البلازمي. في الخاصية الأسموزية ينتقل الماء نحو المحلول الأكثر تركيزا. تنتفخ الخلية في المحلول منخفض التركيز بسبب الخاصية الأسموزية.

في الانتشار المسهل تعبر الأيونات عبر البروتينات الغشائية. الانتشار المسهل نوع من النقل السلبي لأنه يتبع فرق التركيز. تشكل البروتينات القنوية ممرات تسمح بمرور أيونات محددة. تحمل البروتينات الناقلة جزيء الغلوكوز إلى داخل الخلية بالانتشار المسهل.

عندما تنقل الخلية مادة عكس فرق التركيز يسمى ذلك النقل النشط. يحتاج النقل النشط دائما إلى طاقة من جزيء ATP. مضخة الصوديوم والبوتاسيوم مثال واضح على النقل النشط. تستخدم مضخة الصوديوم والبوتاسيوم الطاقة لإخراج الصوديوم وإدخال البوتاسيوم. بهذا يحافظ الغشاء البلازمي على فرق التركيز الذي تعتمد عليه الخلايا العصبية.`;

export const SAMPLES: Sample[] = [
  { id: "biology", label: "Biology", subject: "Membrane transport", source: { key: "sample-biology", title: "Membrane transport", kind: "sample", pages: [BIOLOGY] } },
  { id: "economics", label: "Economics", subject: "Supply and demand", source: { key: "sample-economics", title: "Supply and demand", kind: "sample", pages: [ECONOMICS] } },
  { id: "arabic", label: "العربية", subject: "النقل عبر الغشاء", source: { key: "sample-arabic", title: "النقل عبر الغشاء", kind: "sample", pages: [ARABIC] } },
];
