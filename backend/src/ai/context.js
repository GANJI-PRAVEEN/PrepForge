import Problem from '../models/problems.model.js'
import Topic from '../models/topics.model.js'

// Match exact links only. A similarly titled problem may have different requirements.
const examples = new Map([
  ['two-sum', {
    statement:'Find two distinct positions whose values add up to the target.',
    inputFormat:'Integer array nums and integer target.',
    outputFormat:'Two zero-based indices in either order.',
    constraints:'Exactly one valid pair. An index cannot be reused.'
  }],
  ['binary-search', {
    statement:'Locate the target in a sorted array.',
    inputFormat:'Strictly increasing integer array nums and integer target.',
    outputFormat:'Zero-based index or -1 if absent.',
    constraints:'Distinct elements. Use logarithmic time.'
  }],
  ['maximum-subarray', {
    statement:'Find the largest sum obtainable from a contiguous segment.',
    inputFormat:'Nonempty integer array nums.',
    outputFormat:'One integer, the maximum sum.',
    constraints:'Choose at least one element. Values may be negative.'
  }],
  ['valid-parentheses', {
    statement:'Decide whether the brackets are balanced and properly nested.',
    inputFormat:'A string containing only ()[]{} characters.',
    outputFormat:'Boolean.',
    constraints:'Each closing bracket must match the most recent unmatched opening bracket.'
  }]
])

export async function context(problem) {
  if (!problem) return undefined
  const p = await Problem.findById(problem).lean()
  if (!p) return null
  const topic = await Topic.findOne({sheetId:p.sheetId,topicId:p.topicId}).lean()
  const slug = p.links?.lc_link?.match(/^https:\/\/leetcode\.com\/problems\/([a-z-]+)\/?$/)?.[1]
  const details = examples.get(slug)
  return {
    problemName:p.problemName,topic:topic?.topicName || p.topicId,difficulty:p.difficulty,links:p.links,
    inputFormat:p.inputFormat || details?.inputFormat,
    outputFormat:p.outputFormat || details?.outputFormat,
    constraints:p.constraints || details?.constraints,
    statement:p.statement || details?.statement
  }
}
